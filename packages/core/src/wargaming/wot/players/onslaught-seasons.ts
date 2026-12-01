import { sql } from "drizzle-orm";
import {
  ASSETS_BRANCH,
  ASSETS_REPO,
  onslaughtSeasonsByRegion,
  type OnslaughtSeasonsTable,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { type Region } from "@unicum.gg/wargaming";
import { wg } from "../../client";
import { resolveLiveSeason } from "./onslaught-season";

// Season metadata for the Onslaught boards: the window it covers plus the rank
// thresholds the display colors by (Elite / Master). Dates are ISO strings so
// they cross the API unchanged; `lastRecalculationTs` is unix seconds, the
// source's own "last recomputed" stamp (a finished season stops moving).
export type OnslaughtSeason = {
  eventId: string;
  name: string;
  // The season codename ("Season of the Jade Dragon"), from the client
  // localization (the event board only carries the mode name "Competitive 7").
  // Null when the localization can't be read.
  codename: string | null;
  // The season's ordinal word ("third" for Jade), selecting its themed rank art.
  // Null when the localization can't be read.
  seasonOrdinal: string | null;
  // The wot.assets mirror ref to build rank-art URLs from: null for the current
  // season (use the live branch), or the mirror commit as of a past season's end
  // date (so its art is the one that was live then, not a later year's).
  assetsRef: string | null;
  startDate: string | null;
  endDate: string | null;
  // True once the season's end date has passed (standings are final). Computed
  // server-side so the page never calls an impure clock during render.
  ended: boolean;
  elitePosition: number | null;
  masterPosition: number | null;
  lastRecalculationTs: number | null;
};

// One entry of the season selector. The list mirrors the game's own history (the
// current year's seasons + past years as aggregate archives), so a viewer sees
// we know every season; `available` marks the ones we actually hold standings
// for (the rest render disabled, which is the point — it signals completeness).
export type OnslaughtSeasonRef = {
  key: string;
  label: string;
  /** The ordinal the client releases the season under (`first`, `second`), so a
   * reader sees the season's own name in their language rather than the English
   * codename resolved here. Null for the year archives, which are not seasons. */
  ordinal: string | null;
  available: boolean;
  eventId: string | null;
};

export type OnslaughtSeasonRow = OnslaughtSeasonsTable["$inferSelect"];

// The wot.assets mirror commit that was HEAD at (or before) a given time, so a
// past season's rank art resolves to what the mirror held while it was live
// (the client overwrites those files each year). Cached: a finished season's end
// date never moves, so the answer is stable. Fails open to null (the caller then
// uses the live branch).
const mirrorCommitCache = new Map<string, string>();
// Failures are remembered too, but only briefly, and that asymmetry is the whole
// point. The answer for a finished season never changes, so a hit is cached for
// good; a miss is usually the unauthenticated GitHub quota (60/hour per IP),
// and caching THAT for the life of the process would serve the current year's
// rank art for every past season until the next deploy, silently. Short enough
// to heal on its own, long enough not to hammer the quota that caused it.
const mirrorCommitFailures = new Map<string, number>();
const MIRROR_COMMIT_RETRY_MS = 5 * 60 * 1000;
// In-flight requests, so a cold process serving several ranked profiles at once
// asks GitHub once per date rather than once per reader.
const mirrorCommitInflight = new Map<string, Promise<string | null>>();

export async function mirrorCommitAt(untilIso: string): Promise<string | null> {
  const cached = mirrorCommitCache.get(untilIso);
  if (cached !== undefined) return cached;
  const failedAt = mirrorCommitFailures.get(untilIso);
  if (failedAt != null && Date.now() - failedAt < MIRROR_COMMIT_RETRY_MS) {
    return null;
  }
  const inflight = mirrorCommitInflight.get(untilIso);
  if (inflight) return inflight;
  const request = fetchMirrorCommit(untilIso).finally(() => {
    mirrorCommitInflight.delete(untilIso);
  });
  mirrorCommitInflight.set(untilIso, request);
  return request;
}

async function fetchMirrorCommit(untilIso: string): Promise<string | null> {
  let sha: string | null = null;
  try {
    const res = await fetch(
      `https://api.github.com/repos/${ASSETS_REPO}/commits?sha=${ASSETS_BRANCH}&until=${encodeURIComponent(untilIso)}&per_page=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "unicum.gg",
        },
      },
    );
    if (res.ok) {
      const data = (await res.json()) as Array<{ sha?: string }>;
      sha = data[0]?.sha ?? null;
    }
  } catch {
    sha = null;
  }
  if (sha != null) mirrorCommitCache.set(untilIso, sha);
  else mirrorCommitFailures.set(untilIso, Date.now());
  return sha;
}

/**
 * Every season we hold for a region, newest first, and the one a board reads:
 * `eventId` when it names a season we hold, the newest otherwise. Null when
 * nothing was ever captured.
 *
 * NULLS LAST is load-bearing, not a formality: Postgres sorts DESC with nulls
 * FIRST, so a season row written before its dates were published would take
 * the head and be served as the current season, standings, thresholds and all.
 */
export async function pickOnslaughtSeason(
  region: Region,
  eventId?: string,
): Promise<{ all: OnslaughtSeasonRow[]; season: OnslaughtSeasonRow } | null> {
  const seasons = onslaughtSeasonsByRegion[region];
  const all = await db
    .select()
    .from(seasons)
    .orderBy(sql`${seasons.startDate} DESC NULLS LAST`);
  if (all.length === 0) return null;
  const season =
    (eventId ? all.find((s) => s.eventId === eventId) : undefined) ?? all[0];
  return { all, season };
}

/**
 * The season a board reads, as the API publishes it, plus the selector's whole
 * list. Shared by the player and the clan board, which read one season from
 * two angles and must name it, and offer the others, identically.
 */
export async function describeOnslaughtSeason(
  region: Region,
  allSeasons: OnslaughtSeasonRow[],
  season: OnslaughtSeasonRow,
): Promise<{ season: OnslaughtSeason; seasons: OnslaughtSeasonRef[] }> {
  const isCurrent = season.eventId === allSeasons[0].eventId;

  // Client history (generated from wot-src): the current year's seasons + the
  // finished years kept as aggregate archives. Powers both the codename fallback
  // and the full selector list.
  //
  // Rank art rides along: the current season uses the live mirror, a past one
  // the mirror as it stood at its end date, so the year's art it had while live
  // is frozen even after a newer year overwrites those files.
  const comp7 = wg.region(region).source.comp7;
  const [taxonomy, archiveYears, assetsRef] = await Promise.all([
    comp7.seasonTaxonomy().catch(() => null),
    comp7.archiveYears().catch(() => [] as string[]),
    isCurrent || season.endDate == null
      ? Promise.resolve(null)
      : mirrorCommitAt(season.endDate.toISOString()),
  ]);

  // The live season, resolved from the client taxonomy against our own archive
  // (the client names a whole year at once, so its last entry is the year's last
  // season, not the running one). Used for both the codename fallback below and
  // the selector's entry for a season captured but not yet stamped.
  const live = resolveLiveSeason(taxonomy, allSeasons, allSeasons[0]);

  // Codename/ordinal come from the frozen per-season stamp. Only the current
  // season can be unstamped (a past season was stamped while it was live).
  let codename = season.codename;
  let seasonOrdinal = season.seasonOrdinal;
  if ((codename == null || seasonOrdinal == null) && isCurrent && live) {
    codename ??= live.name;
    seasonOrdinal ??= live.ordinal;
  }

  // The full selector list: every season the game has had, newest first. A
  // season is `available` (selectable) iff we hold its standings; the rest render
  // disabled, which is the point (it shows we know every season). Availability is
  // keyed on the DB rows we hold, NOT the codename stamp: the stamp is frozen by
  // reconcile and lags a fresh capture, and a past year's season must stay
  // reachable even once the current-year taxonomy no longer lists it.
  const dbByCodename = new Map<string, string>(
    allSeasons.flatMap((s) =>
      s.codename ? [[s.codename, s.eventId] as [string, string]] : [],
    ),
  );
  // A just-captured current season isn't stamped yet; it is the live season, so
  // it carries the taxonomy's latest name until reconcile freezes it.
  const newest = allSeasons[0];
  const liveName = live?.name;
  if (newest.codename == null && liveName && !dbByCodename.has(liveName)) {
    dbByCodename.set(liveName, newest.eventId);
  }

  const placed = new Set<string>();
  const seasonsList: OnslaughtSeasonRef[] = [];
  // Only the seasons of this year that have actually started. The client names
  // all three from the year's first day, so listing the taxonomy as-is puts next
  // quarter's seasons at the top of the picker, greyed out as though we were
  // missing their data rather than them not having happened. Cut at the live
  // season, which `resolveLiveSeason` has already located. If it could not be
  // located, the whole year is listed rather than none: the picker showing one
  // season too many is a smaller failure than it showing none at all.
  const played =
    live != null
      ? (taxonomy?.seasons ?? []).filter((s) => s.index <= live.index)
      : (taxonomy?.seasons ?? []);
  for (const s of [...played].reverse()) {
    const eid = dbByCodename.get(s.name) ?? null;
    if (eid) placed.add(eid);
    seasonsList.push({
      key: eid ?? `season:${s.ordinal}`,
      label: s.name,
      ordinal: s.ordinal,
      available: eid != null,
      eventId: eid,
    });
  }
  // Anti-orphan: seasons we hold that the current-year taxonomy doesn't list
  // (e.g. a season of a now-archived year, after the year rolled over). Never
  // hide a season we have data for. Newest first, above the aggregate archives.
  for (const s of allSeasons) {
    if (placed.has(s.eventId)) continue;
    placed.add(s.eventId);
    seasonsList.push({
      key: s.eventId,
      label: s.codename ?? s.name,
      ordinal: s.seasonOrdinal ?? null,
      available: true,
      eventId: s.eventId,
    });
  }
  for (const year of [...archiveYears].reverse()) {
    seasonsList.push({
      key: `archive:${year}`,
      label: `Year of the ${year}`,
      ordinal: null,
      available: false,
      eventId: null,
    });
  }

  return {
    season: {
      eventId: season.eventId,
      name: season.name,
      codename,
      seasonOrdinal,
      assetsRef,
      startDate: season.startDate?.toISOString() ?? null,
      endDate: season.endDate?.toISOString() ?? null,
      ended: season.endDate != null && season.endDate.getTime() < Date.now(),
      elitePosition: season.elitePosition,
      masterPosition: season.masterPosition,
      lastRecalculationTs: season.lastRecalculationTs,
    },
    seasons: seasonsList,
  };
}
