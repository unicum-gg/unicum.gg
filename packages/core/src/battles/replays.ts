import { and, eq, isNull, sql } from "drizzle-orm";
import { env } from "@unicum.gg/shared/env";
import type { Region } from "@unicum.gg/wargaming";
import {
  battleReplays,
  battlesByRegion,
  readReplayHeader,
  recorderPerformance,
  type BattleEconomy,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { s3Error, s3Request, type S3Target } from "@unicum.gg/core/storage/s3";

/**
 * Where a battle's `.wotreplay` file is kept, and how it gets there.
 *
 * Why keep the file at all, when the mod already sends the positions: the
 * samples are 64 KB against the replay's 1.1 MB and they draw a 2D battle
 * perfectly, but they are positions and three angles, nothing else. A 3D view
 * would want shell trajectories, the geometry of each hit and the state of the
 * destructible terrain, and none of that can be collected after the fact. The
 * file is insurance against a decision we have not made yet.
 *
 * It is therefore written once and read almost never, which is what makes a
 * bucket on our own host the right first home for it: no egress to pay, no
 * vendor, and a move to a real provider later is four environment variables
 * because everything here speaks S3 rather than a filesystem.
 *
 * **The bucket has a hard quota** (100 GB, set on the bucket itself, not in
 * this code). That is deliberate and it is the whole safety story: the bucket
 * shares a disk with Postgres, and a disk that fills takes the database and
 * the site down with it. When the quota is reached the store says so plainly
 * and the upload is refused; it never degrades into writing somewhere else.
 */

/** One day of one region, so no directory ever holds a year of files. */
export function replayKey(
  region: Region,
  startedAt: Date,
  arenaUniqueId: string,
  recorder?: number,
): string {
  const year = startedAt.getUTCFullYear();
  const month = String(startedAt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(startedAt.getUTCDate()).padStart(2, "0");
  // One file per recorder: every participant who runs the mod records their
  // own point of view of the same battle. Files archived before that carry
  // the battle id alone, and keep it.
  const name = recorder === undefined ? arenaUniqueId : `${arenaUniqueId}-${recorder}`;
  return `${region}/${year}/${month}/${day}/${name}.wotreplay`;
}

/**
 * The bucket, or null when this deployment has none.
 *
 * Read as a set and all-or-nothing: a half-filled configuration is a mistake
 * someone made in a dashboard, and the useful response to it is the same as to
 * no configuration at all. Throwing here would take down every page in the
 * app over a feature that is allowed to be absent.
 */
export function replayStore(): S3Target | null {
  const endpoint = env.REPLAY_S3_ENDPOINT;
  const bucket = env.REPLAY_S3_BUCKET;
  const keyId = env.REPLAY_S3_KEY_ID;
  const secret = env.REPLAY_S3_SECRET;
  if (!endpoint || !bucket || !keyId || !secret) return null;
  return {
    endpoint: endpoint.replace(/\/+$/, ""),
    bucket,
    region: env.REPLAY_S3_REGION ?? "garage",
    keyId,
    secret,
  };
}

/** Why a file could not be stored, in the terms the caller must act on. */
export enum ReplayStoreError {
  /** No bucket configured. Nothing is wrong; this deployment has no archive. */
  NotConfigured = "not_configured",
  /** The bucket is at its quota. Retrying will not help, so stop asking. */
  Full = "full",
  /** Anything else: unreachable, refused, misconfigured credentials. */
  Failed = "failed",
}

export type ReplayStoreResult =
  | { ok: true; key: string }
  | { ok: false; error: ReplayStoreError; detail?: string };

/**
 * Whether the error S3 returned means "the bucket is full".
 *
 * Checked on the text rather than the status, because the status is not
 * agreed: Garage answers 403 for a quota it enforces itself, AWS answers 400,
 * and the only stable part is the code. Getting this wrong in the safe
 * direction costs a retry; getting it wrong in the other direction makes the
 * mod retry a full bucket forever.
 */
function isFull(detail: string): boolean {
  return /quota|exceeded|too large|no space/i.test(detail);
}

/** Put one replay in the bucket, overwriting nothing that matters. */
export async function storeReplay(
  key: string,
  bytes: Uint8Array,
): Promise<ReplayStoreResult> {
  const target = replayStore();
  if (!target) {
    return { ok: false, error: ReplayStoreError.NotConfigured };
  }

  try {
    const response = await s3Request(target, "PUT", key, {
      body: bytes,
      // Not `application/octet-stream`: a type of our own makes the archive
      // self-describing to anything that browses the bucket later.
      contentType: "application/vnd.wargaming.wotreplay",
    });
    if (response.ok) return { ok: true, key };

    const detail = s3Error(response);
    return {
      ok: false,
      error: isFull(detail) ? ReplayStoreError.Full : ReplayStoreError.Failed,
      detail,
    };
  } catch (err) {
    // The bucket is unreachable. Distinct from a refusal on purpose: the
    // caller should keep the file and try again, not discard it.
    return {
      ok: false,
      error: ReplayStoreError.Failed,
      detail: (err as Error).message,
    };
  }
}

/** Whether a replay is already stored, without pulling a megabyte to find out. */
export async function replayExists(key: string): Promise<boolean> {
  const target = replayStore();
  if (!target) return false;
  try {
    const response = await s3Request(target, "HEAD", key);
    return response.ok;
  } catch {
    // Unknown rather than absent: answering "no" to an unreachable bucket
    // would invite a re-upload of something that is very likely already there.
    return false;
  }
}

/** The stored file, or null when there is none (or no bucket at all). */
export async function fetchReplay(key: string): Promise<Uint8Array | null> {
  const target = replayStore();
  if (!target) return null;
  const response = await s3Request(target, "GET", key);
  if (!response.ok) return null;
  return response.body;
}

/**
 * Where the viewer's answer for one replay is kept once it has been decoded.
 *
 * Decoding is a megabyte of Blowfish, an inflate and a walk over ~3 MB of
 * packets, all on the web's event loop, and the endpoint used to pay it on
 * every view of a battle that can never change. Measured in production: 0.3 to
 * 2 s on a quiet process and 15 s on a busy one, during which nothing else that
 * process serves gets a turn. So it is paid once and the answer is kept beside
 * the file, gzipped (~70 KB against the replay's 1 MB, under a tenth of the
 * quota the file already takes).
 *
 * The answer's FORMAT is in the key, so a change of shape is a cache miss by
 * construction rather than something to purge: the old objects are simply
 * never asked for again.
 */
export function replayViewKey(key: string, format: number): string {
  return `${key}.view${format}.json.gz`;
}

/** The kept answer, or null when it has not been decoded yet (or no bucket). */
export async function fetchReplayView(key: string): Promise<Uint8Array | null> {
  const target = replayStore();
  if (!target) return null;
  try {
    const response = await s3Request(target, "GET", key);
    return response.ok ? response.body : null;
  } catch {
    // A miss rather than a failure: the caller decodes the file instead,
    // which is exactly what it did before this existed.
    return null;
  }
}

/** Keep one decoded answer. Best-effort: a failure only costs a decode later. */
export async function storeReplayView(key: string, gzipped: Uint8Array): Promise<boolean> {
  const target = replayStore();
  if (!target) return false;
  try {
    const response = await s3Request(target, "PUT", key, {
      body: gzipped,
      contentType: "application/json",
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Where one piece of a replay waits while its siblings arrive.
 *
 * Pieces exist because the game cannot put more than 8000000 bytes of body on
 * the wire at once -- measured, and it does not truncate, it sends the request
 * with no body at all -- while a replay plus the base64 it has to travel as
 * can be twice that. A long battle was simply unsendable.
 *
 * Parked as ordinary objects beside the replay rather than held in memory or
 * in a row: the key says everything about what a piece is and which whole it
 * belongs to, so nothing has to be remembered between two requests and two
 * instances of the app answer them identically.
 */
export function replayPartKey(key: string, index: number): string {
  return `${key}.part${index}`;
}

/**
 * The whole file from its pieces, or null when one of them is missing.
 *
 * Missing is an ordinary state, not a fault: pieces arrive one request at a
 * time and the last one is what asks for this.
 */
export async function assembleReplay(
  key: string,
  parts: number,
): Promise<Uint8Array | null> {
  const pieces: Uint8Array[] = [];
  for (let index = 0; index < parts; index += 1) {
    const piece = await fetchReplay(replayPartKey(key, index));
    if (!piece) return null;
    pieces.push(piece);
  }
  const whole = new Uint8Array(pieces.reduce((size, one) => size + one.length, 0));
  let at = 0;
  for (const piece of pieces) {
    whole.set(piece, at);
    at += piece.length;
  }
  return whole;
}

/**
 * Drop every piece of a replay.
 *
 * Called once the whole is stored, and also when a piece is refused: what is
 * left behind otherwise is a few megabytes nothing will ever read, under a key
 * nothing will ever look for.
 */
export async function discardReplayParts(key: string, parts: number): Promise<void> {
  for (let index = 0; index < parts; index += 1) {
    await deleteReplay(replayPartKey(key, index));
  }
}

/** What the row says about a battle somebody is offering a replay for. */
export type ReplayTarget = {
  /** THIS account's recording, already stored, so it can stop holding it. */
  storedKey: string | null;
  /** Whether the sending account actually played in it. */
  wasThere: boolean;
};

/**
 * The battle a replay claims to belong to, looked up by its primary key.
 *
 * `startedAt` comes from the caller rather than being searched for, and that
 * is not a convenience: `started_at` is the partition key, so a lookup by
 * `arena_unique_id` alone would scan every partition of a table that holds a
 * row per battle per region. The mod already has the value, it is the one it
 * sent with the results.
 */
export async function replayTargetOf(
  region: Region,
  arenaUniqueId: string,
  startedAt: Date,
  accountId: number,
): Promise<ReplayTarget | null> {
  const table = battlesByRegion[region];
  const [row] = await db
    .select({
      storedKey: sql<string | null>`(
        SELECT ${battleReplays.key} FROM ${battleReplays}
        WHERE ${battleReplays.region} = ${region}
          AND ${battleReplays.arenaUniqueId} = ${arenaUniqueId}
          AND ${battleReplays.accountId} = ${accountId}
      )`,
      // Asked of Postgres rather than pulled back as an array: `player_ids`
      // holds thirty bigints and the only question is whether one of them is
      // this account, which the GIN index answers without reading the row's
      // thirty-vehicle payload.
      wasThere: sql<boolean>`${table.playerIds} @> ARRAY[${accountId}]::bigint[]`,
    })
    .from(table)
    .where(
      and(eq(table.startedAt, startedAt), eq(table.arenaUniqueId, arenaUniqueId)),
    )
    .limit(1);
  return row ?? null;
}

/**
 * Where a battle's replay sits, or null when none was archived: the given
 * recorder's, or with none named the battle's first.
 *
 * Looked up by `arena_unique_id` alone, without the partition key, which the
 * battle detail already does for the same reason: a reader arrives with a
 * battle id out of a URL and nothing else. Null is the ordinary answer.
 */
export async function storedReplayKey(
  region: Region,
  arenaUniqueId: string,
  recorder?: number,
): Promise<string | null> {
  if (recorder !== undefined) {
    const [row] = await db
      .select({ key: battleReplays.key })
      .from(battleReplays)
      .where(
        and(
          eq(battleReplays.region, region),
          eq(battleReplays.arenaUniqueId, arenaUniqueId),
          eq(battleReplays.accountId, recorder),
        ),
      )
      .limit(1);
    return row?.key ?? null;
  }
  const table = battlesByRegion[region];
  const [row] = await db
    .select({ key: table.replayKey })
    .from(table)
    .where(eq(table.arenaUniqueId, arenaUniqueId))
    .limit(1);
  return row?.key ?? null;
}

/** Count one download of a recorder's replay. Fire and forget. */
export async function countReplayDownload(
  region: Region,
  arenaUniqueId: string,
  recorder: number,
): Promise<void> {
  await db
    .update(battleReplays)
    .set({ downloads: sql`${battleReplays.downloads} + 1` })
    .where(
      and(
        eq(battleReplays.region, region),
        eq(battleReplays.arenaUniqueId, arenaUniqueId),
        eq(battleReplays.accountId, recorder),
      ),
    );
}

/** Count one view of a recorder's replay page. Fire and forget. */
export async function countReplayView(
  region: Region,
  arenaUniqueId: string,
  recorder: number,
): Promise<void> {
  await db
    .update(battleReplays)
    .set({ views: sql`${battleReplays.views} + 1` })
    .where(
      and(
        eq(battleReplays.region, region),
        eq(battleReplays.arenaUniqueId, arenaUniqueId),
        eq(battleReplays.accountId, recorder),
      ),
    );
}

/** What the viewer needs about a battle besides its file: who died, and when. */
export type ReplayBattle = {
  key: string;
  /** The battle's own length in seconds, which anchors the replay's clock. */
  duration: number | null;
  /** The arena it was played on, which names the picture to draw it over. */
  mapName: string;
  /** The mode, since a mode can redraw the map into a smaller play area. */
  gameplayId: string | null;
  vehicles: {
    id: number;
    /** Which side, so tracks can be coloured without the battle's document. */
    team: number;
    lifeTime: number;
    died: boolean;
    /**
     * HOW it died, as the game's own code, or null for a survivor.
     *
     * The game names each one (`common/vehicleState/dead5` is "Vehicle
     * drowned", `dead2` is "Destroyed by ramming"), so a page that only says
     * "destroyed" is throwing away something the battle already knows.
     */
    deathReason: number | null;
    maxHealth: number;
  }[];
};

/**
 * The stored replay and the battle's own account of who survived it.
 *
 * Read together because they only mean anything together: `lifeTime` is in
 * battle seconds while a replay's clock starts during the countdown, so one
 * without the other cannot say when, on the recording, a vehicle stopped
 * being alive.
 */
export async function replayBattle(
  region: Region,
  arenaUniqueId: string,
  recorder?: number,
): Promise<ReplayBattle | null> {
  const table = battlesByRegion[region];
  const [row] = await db
    .select({
      key:
        recorder === undefined
          ? table.replayKey
          : sql<string | null>`(
              SELECT ${battleReplays.key} FROM ${battleReplays}
              WHERE ${battleReplays.region} = ${region}
                AND ${battleReplays.arenaUniqueId} = ${arenaUniqueId}
                AND ${battleReplays.accountId} = ${recorder}
            )`,
      duration: table.duration,
      mapName: table.mapName,
      gameplayId: table.gameplayId,
      vehicles: table.vehicles,
    })
    .from(table)
    .where(eq(table.arenaUniqueId, arenaUniqueId))
    .limit(1);
  if (!row?.key) return null;
  return {
    key: row.key,
    duration: row.duration,
    mapName: row.mapName,
    gameplayId: row.gameplayId,
    vehicles: row.vehicles.map((vehicle) => ({
      id: vehicle.id,
      team: vehicle.team,
      lifeTime: Number(vehicle.lifeTime ?? 0),
      // `deathReason` is -1 for a vehicle that was still alive at the end and
      // a reason code otherwise, so anything at or above zero died.
      died: Number(vehicle.deathReason ?? -1) >= 0,
      deathReason:
        Number(vehicle.deathReason ?? -1) >= 0
          ? Number(vehicle.deathReason)
          : null,
      maxHealth: Number(vehicle.maxHealth ?? 0),
    })),
  };
}

/**
 * What the recorder scored in this battle, read off the battle's own row.
 *
 * Copied onto the recording so the catalogue can rank on it without unpacking
 * every battle's `vehicles` per page (see `battleReplays.leadDamage`). One read
 * on the battle's primary key, beside the two writes this function already
 * makes and the header it already parses. Absent when the battle is not stored
 * yet, which leaves the columns null for the backfill to fill in.
 */
async function recorderLine(
  region: Region,
  arenaUniqueId: string,
  startedAt: Date,
  recorder: number,
): Promise<{ damage: number; xp: number; kills: number; assist: number } | null> {
  const table = battlesByRegion[region];
  const num = (name: string) => sql`coalesce((v->>${name})::int, 0)`;
  // The BEST of the recorder's lines per column, which is what the catalogue's
  // lateral used to compute per order: a respawn mode (Frontline) gives one
  // account several lines, and each order ranks on its own maximum, so the
  // columns need not name the same line.
  const [row] = (await db.execute(sql`
    SELECT max(${num("damage")}) AS damage, max(${num("xp")}) AS xp,
           max(${num("kills")}) AS kills,
           max(${num("radio")} + ${num("track")} + ${num("stun")}) AS assist
    FROM ${table}, LATERAL jsonb_array_elements(${table.vehicles}) v
    WHERE ${table.startedAt} = ${startedAt}
      AND ${table.arenaUniqueId} = ${arenaUniqueId}
      AND (v->>'account')::bigint = ${recorder}
  `)) as unknown as Array<{
    damage: number | null;
    xp: number | null;
    kills: number | null;
    assist: number | null;
  }>;
  // An aggregate always answers one row, so "no line" reads as a null max
  // rather than as no row at all.
  if (row?.damage == null) return null;
  return {
    damage: Number(row.damage),
    xp: Number(row.xp ?? 0),
    kills: Number(row.kills ?? 0),
    assist: Number(row.assist ?? 0),
  };
}

/**
 * Write down a stored recording: its recorder, its key, and what its own
 * results say about the recorder (economy, per-enemy performance, mastery).
 *
 * The battle's `replay_key` / `replay_by` keep naming its FIRST file, which the
 * readers that only ask "is there a replay" read. An upsert, so a recorder
 * offering the same file again only refreshes what was read from it.
 */
export async function recordReplay(input: {
  region: Region;
  arenaUniqueId: string;
  startedAt: Date;
  recorder: number;
  key: string;
  bytes: Uint8Array;
  /** The recorder's economy, already mapped by the caller from the file. */
  personal?: BattleEconomy | null;
}): Promise<void> {
  let performance: ReturnType<typeof recorderPerformance> = null;
  try {
    performance = recorderPerformance(readReplayHeader(input.bytes));
  } catch {
    // An unreadable header still names a stored file; the panel shows less.
  }
  const table = battlesByRegion[input.region];
  const lead = await recorderLine(input.region, input.arenaUniqueId, input.startedAt, input.recorder);
  await db
    .insert(battleReplays)
    .values({
      region: input.region,
      arenaUniqueId: input.arenaUniqueId,
      startedAt: input.startedAt,
      accountId: input.recorder,
      key: input.key,
      personal: input.personal ?? null,
      details: performance?.details ?? null,
      markOfMastery: performance?.markOfMastery ?? null,
      leadDamage: lead?.damage ?? null,
      leadXp: lead?.xp ?? null,
      leadKills: lead?.kills ?? null,
      leadAssist: lead?.assist ?? null,
    })
    .onConflictDoUpdate({
      target: [battleReplays.region, battleReplays.arenaUniqueId, battleReplays.accountId],
      set: {
        key: input.key,
        personal: sql`coalesce(excluded.personal, ${battleReplays.personal})`,
        details: sql`coalesce(excluded.details, ${battleReplays.details})`,
        markOfMastery: sql`coalesce(excluded.mark_of_mastery, ${battleReplays.markOfMastery})`,
        leadDamage: sql`coalesce(excluded.lead_damage, ${battleReplays.leadDamage})`,
        leadXp: sql`coalesce(excluded.lead_xp, ${battleReplays.leadXp})`,
        leadKills: sql`coalesce(excluded.lead_kills, ${battleReplays.leadKills})`,
        leadAssist: sql`coalesce(excluded.lead_assist, ${battleReplays.leadAssist})`,
      },
    });
  await db
    .update(table)
    .set({ replayKey: input.key, replayStoredAt: new Date(), replayBy: input.recorder })
    .where(
      and(
        eq(table.startedAt, input.startedAt),
        eq(table.arenaUniqueId, input.arenaUniqueId),
        isNull(table.replayKey),
      ),
    );
}

/** Remove one replay. Used by retention, never by a request from outside. */
export async function deleteReplay(key: string): Promise<boolean> {
  const target = replayStore();
  if (!target) return false;
  const response = await s3Request(target, "DELETE", key);
  // S3 answers 204 for a delete, and also for deleting what was not there.
  return response.ok || response.status === 404;
}

/**
 * Read what the archived files say about their recorders (per-enemy
 * performance and mastery badge) for every replay that does not carry it yet.
 * Resumable by construction: it only picks rows still missing it.
 */
export async function backfillReplayFiles(
  region: Region,
  options: { limit?: number; onProgress?: (done: number, filled: number) => void } = {},
): Promise<{ done: number; filled: number }> {
  const rows = await db
    .select({
      arenaUniqueId: battleReplays.arenaUniqueId,
      accountId: battleReplays.accountId,
      key: battleReplays.key,
    })
    .from(battleReplays)
    .where(and(eq(battleReplays.region, region), isNull(battleReplays.markOfMastery)))
    .limit(options.limit ?? 1_000_000);
  let done = 0;
  let filled = 0;
  for (const row of rows) {
    const bytes = await fetchReplay(row.key);
    let performance: ReturnType<typeof recorderPerformance> = null;
    try {
      performance = bytes ? recorderPerformance(readReplayHeader(bytes)) : null;
    } catch {
      performance = null;
    }
    // Marked read either way (-1 when nothing could be), so a file with no
    // results is not fetched again on every run.
    await db
      .update(battleReplays)
      .set({
        details: performance?.details ?? null,
        markOfMastery: performance?.markOfMastery ?? -1,
      })
      .where(
        and(
          eq(battleReplays.region, region),
          eq(battleReplays.arenaUniqueId, row.arenaUniqueId),
          eq(battleReplays.accountId, row.accountId),
        ),
      );
    if (performance) filled += 1;
    done += 1;
    if (done % 50 === 0) options.onProgress?.(done, filled);
  }
  return { done, filled };
}
