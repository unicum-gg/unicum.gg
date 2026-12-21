import { and, asc, gte, isNull, sql } from "drizzle-orm";
import type { APIEmbedField } from "discord-api-types/v10";
import {
  APP_IDENTITY,
  buildTankSlugIndex,
  env,
  markRecords,
  RegionCapability,
  regionsWith,
  type VehicleMeta,
} from "@unicum.gg/shared";
import { Region, REGION_LABEL } from "@unicum.gg/wargaming";
import { db } from "@unicum.gg/core/db";
import {
  AnnouncementColor,
  clamp,
  DISCORD_LIMITS,
  packBlocks,
  postAnnouncement,
  type Announcement,
  type LinkButton,
} from "@unicum.gg/core/discord/announce";
import { getVehicleEncyclopedia } from "@unicum.gg/core/wargaming/wot/tanks/encyclopedia";
import { detectMarkRecords, findMarkRecords } from "./detect";

/**
 * `#mark-records`: who just three-marked a vehicle in fewer battles than anyone
 * we have seen, announced within minutes of the read that found it.
 *
 * `./detect` finds them in `*_tank_mark_holders` and queues them in
 * `mark_records`; this posts whatever is waiting as one card. Nearly always
 * that is one record, since a tick runs every two minutes, but a batch (a
 * redeploy, Discord down for a while) is one card with the rest in its
 * thread rather than a burst of pings.
 *
 * Every figure is the `marked_by` the Marks tab prints as `≤ N`: battles at the
 * first snapshot carrying the third mark, an upper bound, said in the footer.
 */

/** Records on the card; the rest are in the thread. */
const CARD_RECORDS = 8;
/** A record still unposted after this long is old news and is dropped. */
const STALE_DAYS = 1;

export enum MarkRecordsOutcome {
  Off = "off",
  UpToDate = "up-to-date",
  Announced = "announced",
  Failed = "failed",
}

export type MarkRecordsResult = {
  outcome: MarkRecordsOutcome;
  count: number;
  announcement: Announcement | null;
};

export function markRecordsEnabled(): boolean {
  return Boolean(env.DISCORD_BOT_TOKEN && env.DISCORD_MARK_RECORDS_CHANNEL_ID);
}

type PendingRecord = typeof markRecords.$inferSelect;

type Vehicle = { meta: VehicleMeta; slug: string };

/** Names and slugs from the EU catalogue: a vehicle has one name everywhere,
 * and the other realms' catalogues are subsets of it. */
async function loadVehicles(): Promise<Map<number, Vehicle>> {
  const encyclopedia = await getVehicleEncyclopedia(Region.EU);
  const slugs = buildTankSlugIndex(encyclopedia).idToSlug;
  const out = new Map<number, Vehicle>();
  for (const [id, meta] of Object.entries(encyclopedia)) {
    const slug = slugs.get(Number(id));
    if (slug) out.set(Number(id), { meta, slug });
  }
  return out;
}

const marksUrl = (region: string, slug: string) =>
  `${APP_IDENTITY.URL}/${region}/tanks/${slug}/marks`;

const playerUrl = (region: string, nickname: string) =>
  `${APP_IDENTITY.URL}/${region}/players/${encodeURIComponent(nickname)}`;

const regionTag = (region: string) =>
  REGION_LABEL[region as Region] ?? region.toUpperCase();

function recordLines(r: PendingRecord): string {
  const holder = `**[${r.nickname}](${playerUrl(r.region, r.nickname)})** · 3 marks in ≤ ${r.markedBy} battles`;
  const before =
    r.previousNickname && r.previousMarkedBy != null
      ? `Previous best: ${r.previousNickname}, ≤ ${r.previousMarkedBy} battles`
      : "The first three-mark holder we have seen on it";
  return `${holder}\n${before}`;
}

function recordField(r: PendingRecord, v: Vehicle): APIEmbedField {
  return {
    name: clamp(
      `[${regionTag(r.region)}] ${v.meta.name} · tier ${v.meta.tier}`,
      DISCORD_LIMITS.fieldName,
    ),
    value: clamp(
      `${recordLines(r)}\n[All holders](${marksUrl(r.region, v.slug)})`,
      DISCORD_LIMITS.fieldValue,
    ),
  };
}

/** Build the card for a batch of records, highest tier first, then the
 * fewest battles. Null when none of them names a vehicle we know. */
export function buildMarkRecordsAnnouncement(
  records: PendingRecord[],
  vehicles: Map<number, Vehicle>,
): Announcement | null {
  const named = records
    .flatMap((r) => {
      const v = vehicles.get(Number(r.tankId));
      return v ? [{ r, v }] : [];
    })
    .sort(
      (a, b) => b.v.meta.tier - a.v.meta.tier || a.r.markedBy - b.r.markedBy,
    );
  if (named.length === 0) return null;

  const n = named.length;
  const title =
    n === 1
      ? `New fastest three marks on the ${named[0].v.meta.name}`
      : `${n} new fastest three marks`;
  const hidden = n - Math.min(n, CARD_RECORDS);
  const buttons: LinkButton[] = named.slice(0, 3).map(({ r, v }) => ({
    label: `${v.meta.shortName} [${regionTag(r.region)}]`,
    url: marksUrl(r.region, v.slug),
  }));

  return {
    pingRoleId: env.DISCORD_MARK_RECORDS_ROLE_ID ?? null,
    embeds: [
      {
        color: AnnouncementColor.Records,
        author: { name: `${APP_IDENTITY.NAME} · Mark records` },
        title: clamp(title, DISCORD_LIMITS.title),
        url: marksUrl(named[0].r.region, named[0].v.slug),
        description:
          "Players who just three-marked a vehicle in fewer battles than anyone we track.",
        fields: named
          .slice(0, CARD_RECORDS)
          .map(({ r, v }) => recordField(r, v)),
        footer: {
          text: [
            hidden > 0
              ? `+${hidden} more ${hidden === 1 ? "vehicle" : "vehicles"} in the thread`
              : "",
            "Battles counted at the first snapshot showing the third mark, so at most that many",
          ]
            .filter(Boolean)
            .join(" · "),
        },
        timestamp: new Date().toISOString(),
      },
    ],
    buttons,
    thread:
      hidden > 0
        ? {
            name: `${n} new fastest three marks`,
            messages: packBlocks(
              named.map(
                ({ r, v }) =>
                  `**[${regionTag(r.region)}] ${v.meta.name}** · tier ${v.meta.tier}\n${recordLines(r)}`,
              ),
            ),
          }
        : undefined,
  };
}

/**
 * Detect, then post what is queued. A record is stamped only once its card is
 * posted, so a failed post leaves the batch for the next tick.
 */
export async function publishMarkRecords({
  dryRun = false,
  windowHours,
}: {
  /** Build the card from what the window holds, queue and post nothing. */
  dryRun?: boolean;
  windowHours?: number;
} = {}): Promise<MarkRecordsResult> {
  const channelId = env.DISCORD_MARK_RECORDS_CHANNEL_ID;
  if (dryRun) {
    const found = (
      await Promise.all(
        regionsWith(RegionCapability.Players).map((r) =>
          findMarkRecords(r, windowHours),
        ),
      )
    ).flat() as PendingRecord[];
    const announcement =
      found.length > 0
        ? buildMarkRecordsAnnouncement(found, await loadVehicles())
        : null;
    return {
      outcome: announcement
        ? MarkRecordsOutcome.Announced
        : MarkRecordsOutcome.UpToDate,
      count: found.length,
      announcement,
    };
  }
  if (!markRecordsEnabled() || !channelId) {
    return { outcome: MarkRecordsOutcome.Off, count: 0, announcement: null };
  }
  await detectMarkRecords();
  const pending = await db
    .select()
    .from(markRecords)
    .where(
      and(
        isNull(markRecords.announcedAt),
        gte(
          markRecords.detectedAt,
          sql`now() - make_interval(days => ${STALE_DAYS})`,
        ),
      ),
    )
    .orderBy(asc(markRecords.detectedAt));
  if (pending.length === 0) {
    return {
      outcome: MarkRecordsOutcome.UpToDate,
      count: 0,
      announcement: null,
    };
  }

  const announcement = buildMarkRecordsAnnouncement(
    pending,
    await loadVehicles(),
  );
  if (!announcement) {
    return {
      outcome: MarkRecordsOutcome.UpToDate,
      count: 0,
      announcement: null,
    };
  }

  const messageId = await postAnnouncement(channelId, announcement);
  if (!messageId) {
    return {
      outcome: MarkRecordsOutcome.Failed,
      count: pending.length,
      announcement,
    };
  }
  // The whole batch is stamped, the records naming no vehicle we know
  // included: they will never be postable, and left pending they would be
  // read again every tick. By key rather than by `detected_at`, which
  // Postgres holds to the microsecond and a JS Date only to the millisecond:
  // bounded by the date, the newest row of the batch matched nothing and the
  // card went out again on the next tick.
  await db
    .update(markRecords)
    .set({ announcedAt: new Date(), messageId })
    .where(
      and(
        isNull(markRecords.announcedAt),
        sql`(${markRecords.region}, ${markRecords.tankId}, ${markRecords.accountId}) IN (${sql.join(
          pending.map((r) => sql`(${r.region}, ${r.tankId}, ${r.accountId})`),
          sql`, `,
        )})`,
      ),
    );
  return {
    outcome: MarkRecordsOutcome.Announced,
    count: pending.length,
    announcement,
  };
}
