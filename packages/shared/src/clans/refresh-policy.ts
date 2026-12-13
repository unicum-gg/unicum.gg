/**
 * How often a tracked clan is re-read, keyed on how many members it holds.
 *
 * The direct counterpart of `STRONGHOLD_CADENCE_MS` beside it, and the repair
 * of the defect that file's own comment names: the Stronghold half was given a
 * cadence and the clan half kept the flat 24h floor it describes, "plus
 * whatever order the backfill happened to reach a clan in".
 *
 * A flat floor spends the realm's budget evenly over a population that is not
 * evenly interesting, and the arithmetic says so rather than the taste.
 * Measured on Europe, 2026-12-13: 139,636 living clans against a drain of
 * 2,128 an hour, so a flat 24h asks for 5,818 an hour and the realm sat at
 * 62.2h on its oldest clan with 87,728 of them past the cutoff. A clan of
 * thirty players was therefore read every 2.7 days, not every day, and the
 * promise of the column was already broken for the clans a reader opens.
 *
 * Keyed on members rather than on battles, which is the one choice here worth
 * defending. A clan's size is in the `clans/info` response the drain already
 * holds, so the bucket costs no request to know, and it is what decides how
 * much a refresh can even change: a roster of one moves by at most one row.
 * Stronghold activity would be the finer signal and is the wrong one to reuse,
 * since it is read from a different host on its own budget and the majority of
 * clans have no fort at all, so it would bucket most of the realm on an
 * absence.
 *
 * Steady-state cost on Europe once the id space is enumerated (224,235 living
 * clans, the 139,636 held plus the ~84,600 the walk adds, extrapolated from
 * the 874-clan size sample): 60,364 clans a day, 2,515 an hour. The flat floor
 * over that same population would ask for 9,343 an hour, so the cadence is a
 * 3.7x reduction and brings the demand within 18% of today's measured drain
 * instead of 4.4x over it. And it spends that budget where it changes
 * something: a 30+ clan gains a true 24h where it had 2.7 days.
 */
export enum ClanSizeBucket {
  /** 30 or more members. The clans a reader looks up. */
  Large = "large",
  /** 10 to 29 members. */
  Medium = "medium",
  /** 2 to 9 members. */
  Small = "small",
  /** Exactly one member. 73% of what the id-space walk adds. */
  Solo = "solo",
  /** A living clan with nobody in it. */
  Empty = "empty",
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Target time between two reads of a clan in this bucket.
 *
 * There is no "never read" member, for `STRONGHOLD_CADENCE_MS`'s reason one
 * table over: that state is a null `last_refreshed_at`, which the selection
 * coalesces to the epoch and so sorts to the head of the claim on its own. A
 * clan the id-space walk has just queued is therefore read once at full
 * priority, and only then does its size decide when it comes back.
 */
export const CLAN_CADENCE_MS: Record<ClanSizeBucket, number> = {
  [ClanSizeBucket.Large]: 24 * HOUR_MS,
  [ClanSizeBucket.Medium]: 2 * DAY_MS,
  [ClanSizeBucket.Small]: 4 * DAY_MS,
  [ClanSizeBucket.Solo]: 14 * DAY_MS,
  [ClanSizeBucket.Empty]: 30 * DAY_MS,
};

export const CLAN_BUCKET_LABEL: Record<ClanSizeBucket, string> = {
  [ClanSizeBucket.Large]: "30 or more members",
  [ClanSizeBucket.Medium]: "10 to 29 members",
  [ClanSizeBucket.Small]: "2 to 9 members",
  [ClanSizeBucket.Solo]: "One member",
  [ClanSizeBucket.Empty]: "No members",
};

/**
 * The lowest member count in each bucket, descending.
 *
 * The selection's SQL is GENERATED from this rather than written beside it, so
 * the thresholds and the cadences have one definition. A second, SQL-shaped
 * copy of "how a roster becomes a cadence" is a second answer waiting to
 * disagree, which is the lesson `buildPlayerMarkCounts` already carries.
 */
export const CLAN_BUCKETS_BY_SIZE: readonly {
  bucket: ClanSizeBucket;
  minMembers: number;
}[] = [
  { bucket: ClanSizeBucket.Large, minMembers: 30 },
  { bucket: ClanSizeBucket.Medium, minMembers: 10 },
  { bucket: ClanSizeBucket.Small, minMembers: 2 },
  { bucket: ClanSizeBucket.Solo, minMembers: 1 },
  { bucket: ClanSizeBucket.Empty, minMembers: 0 },
];

/** Which bucket a clan of this size falls into. */
export function clanSizeBucket(membersCount: number): ClanSizeBucket {
  for (const { bucket, minMembers } of CLAN_BUCKETS_BY_SIZE) {
    if (membersCount >= minMembers) return bucket;
  }
  return ClanSizeBucket.Empty;
}

/** When a clan of this size, read now, should next be read. */
export function clanRefreshDueAt(membersCount: number, from = Date.now()): Date {
  return new Date(from + CLAN_CADENCE_MS[clanSizeBucket(membersCount)]);
}
