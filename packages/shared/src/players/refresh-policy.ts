import { type AnyColumn, type SQL, sql } from "drizzle-orm";
import { Region } from "@unicum.gg/wargaming";

/**
 * Activity buckets keyed on `players.last_battle_at` (and `soft_deleted_at`
 * for the Hidden case). Used by the snapshot cron (to decide who is due)
 * and by /coverage (to report on-time rates).
 *
 * `Unfetched` is special: `last_battle_at IS NULL` means we know the
 * account exists (discovered via clan walk) but never successfully fetched.
 * These are real players with real history (sampled 100 random EU, 99 had
 * battles, 80 had 1000+) and get top priority.
 *
 * `Hidden` is the dead-end: `last_battle_at IS NULL AND soft_deleted_at IS
 * NOT NULL`. WG returned null on 3 consecutive fetches so we flagged it
 * (anonymized accounts, GDPR-purged, restricted, etc.). Excluded from the
 * cron for 30 days, then re-tried once in case the account came back.
 */
export enum ActivityBucket {
  Unfetched = "unfetched",
  Hidden = "hidden",
  Active24h = "active_24h",
  Active7d = "active_7d",
  Recent30d = "recent_30d",
  Recent90d = "recent_90d",
  Dormant1y = "dormant_1y",
  Inactive = "inactive",
}

export const ACTIVITY_BUCKET_ORDER: readonly ActivityBucket[] = [
  ActivityBucket.Unfetched,
  ActivityBucket.Hidden,
  ActivityBucket.Active24h,
  ActivityBucket.Active7d,
  ActivityBucket.Recent30d,
  ActivityBucket.Recent90d,
  ActivityBucket.Dormant1y,
  ActivityBucket.Inactive,
];

export const ACTIVITY_BUCKET_LABEL: Record<ActivityBucket, string> = {
  [ActivityBucket.Unfetched]: "Awaiting first snapshot",
  [ActivityBucket.Hidden]: "Hidden by Wargaming",
  [ActivityBucket.Active24h]: "Active < 24h",
  [ActivityBucket.Active7d]: "Active < 7d",
  [ActivityBucket.Recent30d]: "Recent < 30d",
  [ActivityBucket.Recent90d]: "Recent < 90d",
  [ActivityBucket.Dormant1y]: "Dormant < 1y",
  [ActivityBucket.Inactive]: "Inactive > 1y",
};

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * How old `last_battle_at` may be for a row to fall in each bucket, in the
 * order the buckets are tested. `Inactive` is the open end.
 *
 * Every SQL `CASE` below is GENERATED from this list and from the cadence
 * record beside it, rather than written out again in SQL. The thresholds used
 * to live twice (here as numbers, there as `INTERVAL` literals) and the
 * cadences three times (the record, `refreshCutoffSql`, `dueAtSql`, plus a
 * fourth copy in `computeDueAt`), which is the defect `clanDueAtSql` already
 * names one table over: a second, SQL-shaped copy of "how an account becomes a
 * cadence" is a second answer waiting to disagree. It became load-bearing the
 * day a region needed its own cadences, since five of those copies would then
 * have had to learn about regions independently.
 */
const ACTIVITY_THRESHOLDS: readonly {
  bucket: ActivityBucket;
  maxAgeMs: number;
}[] = [
  { bucket: ActivityBucket.Active24h, maxAgeMs: DAY_MS },
  { bucket: ActivityBucket.Active7d, maxAgeMs: 7 * DAY_MS },
  { bucket: ActivityBucket.Recent30d, maxAgeMs: 30 * DAY_MS },
  { bucket: ActivityBucket.Recent90d, maxAgeMs: 90 * DAY_MS },
  { bucket: ActivityBucket.Dormant1y, maxAgeMs: 365 * DAY_MS },
  { bucket: ActivityBucket.Inactive, maxAgeMs: Number.POSITIVE_INFINITY },
];

export type RefreshCadence = Record<ActivityBucket, number>;

/**
 * Per-bucket target time between two refreshes, for a realm we hold a
 * credential of our own for. Tuned to keep total refresh volume under the WG
 * API rate limit while staying fresh on accounts anyone looks at.
 * `Unfetched = 0` is a sentinel meaning "always due, top priority" — the cron
 * picks them every tick until the queue drains.
 */
const DEFAULT_REFRESH_CADENCE_MS: RefreshCadence = {
  [ActivityBucket.Unfetched]: 0,
  [ActivityBucket.Hidden]: 30 * DAY_MS,
  [ActivityBucket.Active24h]: 6 * HOUR_MS,
  [ActivityBucket.Active7d]: 24 * HOUR_MS,
  [ActivityBucket.Recent30d]: 3 * DAY_MS,
  [ActivityBucket.Recent90d]: 7 * DAY_MS,
  [ActivityBucket.Dormant1y]: 30 * DAY_MS,
  [ActivityBucket.Inactive]: 90 * DAY_MS,
};

/**
 * The realms whose cadences are not the default, with what they are instead.
 *
 * An explicit list of exceptions rather than a total record, like
 * `catalogueApiRegion` beside it: the default is the right answer for any realm
 * we hold a key of our own for, and what makes a realm an exception is reading
 * through a credential measured in a request a second.
 *
 * China is the one entry, and its figures are measured rather than scaled down
 * from Europe's by eye. Its documented-API consumer gets about 14,350 accepted
 * requests a day (one full survey of the realm, 2026-12-22: 738,539 accounts
 * asked over 12h21, 4,881 refusals, 0.166 accepted requests a second), and the
 * clan rotation held its own cadence throughout, so that budget is in addition
 * to it rather than taken off it. A snapshot costs ~1.03 of those requests:
 * `account/info`, `account/wtr` and `account/achievements` all batch a hundred
 * accounts to the request, and `tanks/stats` alone is one call per account.
 *
 * The tiers below are the ones whose steady-state demand fits inside that with
 * room left for the on-demand queue a page view fills, measured against the
 * realm's own activity (2026-12-22: 145,082 accounts played inside 24 hours,
 * 284,439 inside 7 days, 359,000 inside 30 days, of 746,788 we hold a date
 * for). Bucket by bucket, asked per day x cost per ask: 6,909 x 1.04, 3,097 x
 * 0.94, 828 x 0.53, 474 x 0.22, 554 x 0.06, 546 x 0.04, so about 10,700
 * requests a day, 75% of the budget.
 *
 * It is a fortnight-to-monthly rotation rather than Europe's hours, and what
 * that buys is said plainly on the coverage page, which reads these figures:
 * the 24h and 7d columns stay the business of a page view, and what the sweep
 * gives the realm is a battle count and a career record for every account that
 * plays, where today it holds one for 1.8% of them. Against the 1 to 9
 * snapshots a day a page view alone was landing.
 */
const REGION_REFRESH_CADENCE_MS: Partial<Record<Region, RefreshCadence>> = {
  [Region.CN]: {
    [ActivityBucket.Unfetched]: 0,
    [ActivityBucket.Hidden]: 30 * DAY_MS,
    [ActivityBucket.Active24h]: 21 * DAY_MS,
    [ActivityBucket.Active7d]: 45 * DAY_MS,
    [ActivityBucket.Recent30d]: 90 * DAY_MS,
    [ActivityBucket.Recent90d]: 120 * DAY_MS,
    [ActivityBucket.Dormant1y]: 240 * DAY_MS,
    [ActivityBucket.Inactive]: 365 * DAY_MS,
  },
};

/** The cadences this realm is read at. */
export function refreshCadenceMs(region: Region): RefreshCadence {
  return REGION_REFRESH_CADENCE_MS[region] ?? DEFAULT_REFRESH_CADENCE_MS;
}

export function formatCadence(ms: number): string {
  if (ms === 0) return "ASAP";
  if (ms < DAY_MS) return `${Math.round(ms / HOUR_MS)}h`;
  return `${Math.round(ms / DAY_MS)}d`;
}

/**
 * A bound interval, so a cadence read from the record above reaches Postgres as
 * a parameter rather than as a string spliced into the statement.
 */
const interval = (ms: number): SQL =>
  sql`(INTERVAL '1 second' * ${Math.round(ms / 1000)})`;

/**
 * The `WHEN ... THEN ...` arms every CASE below shares: one arm per bucket, in
 * threshold order, with `then` deciding what the arm resolves to.
 */
function bucketCase(
  lastBattle: AnyColumn | SQL,
  cadence: RefreshCadence,
  then: (cadenceMs: number) => SQL,
): SQL {
  const arms = ACTIVITY_THRESHOLDS.filter(
    ({ maxAgeMs }) => Number.isFinite(maxAgeMs),
  ).map(
    ({ bucket, maxAgeMs }) =>
      sql`WHEN ${lastBattle} > NOW() - ${interval(maxAgeMs)} THEN ${then(cadence[bucket])}`,
  );
  const fallthrough = ACTIVITY_THRESHOLDS[ACTIVITY_THRESHOLDS.length - 1];
  return sql.join(
    [...arms, sql`ELSE ${then(cadence[fallthrough.bucket])}`],
    sql` `,
  );
}

/**
 * SQL CASE that resolves to the refresh cutoff for the given last-battle
 * column. A row is "due for refresh" when its `last_seen_at` is older than
 * this value.
 *
 * For Unfetched (`last_battle_at IS NULL`) we return `NOW() + 1 day`, which
 * is always strictly greater than any current `last_seen_at` — so the WHERE
 * `last_seen_at < cutoff` always matches and the row is perpetually due.
 */
export function refreshCutoffSql(
  region: Region,
  lastBattle: AnyColumn | SQL,
): SQL {
  const cadence = refreshCadenceMs(region);
  return sql`CASE
    WHEN ${lastBattle} IS NULL THEN NOW() + INTERVAL '1 day'
    ${bucketCase(lastBattle, cadence, (ms) => sql`NOW() - ${interval(ms)}`)}
  END`;
}

/**
 * SQL for the `due_at` column: the wall-clock time a row (whose `last_seen_at`
 * is NOW at write time) next becomes due. It is the sargable inverse of
 * {@link refreshCutoffSql}: a row is due when `due_at <= NOW()`, which is
 * exactly `last_seen_at < refreshCutoffSql(last_battle_at)` evaluated at the
 * moment `last_seen_at` was stamped — but as a plain timestamp comparison it can
 * use a btree index instead of seq-scanning the whole players table every claim.
 *
 * `due_at = NOW() + cadence(last_battle_at)`. Unfetched rows (`last_battle_at IS
 * NULL`) map to `epoch` (perpetually due, top priority — the head of a
 * `due_at ASC` scan), mirroring the `NOW() + 1 day` cutoff sentinel.
 *
 * `${lastBattle}` is an expression, so pass the column (`players.lastBattleAt`)
 * for a set-from-columns UPDATE, or a bound value (`sql\`${date}\``) for an
 * upsert that already knows the fresh last-battle timestamp.
 */
export function dueAtSql(region: Region, lastBattle: AnyColumn | SQL): SQL {
  const cadence = refreshCadenceMs(region);
  return sql`CASE
    WHEN ${lastBattle} IS NULL THEN 'epoch'::timestamptz
    ${bucketCase(lastBattle, cadence, (ms) => sql`NOW() + ${interval(ms)}`)}
  END`;
}

/**
 * JS mirror of {@link dueAtSql} for the upsert write paths, where
 * `last_battle_at` is a known `Date` value. `dueAtSql` takes a SQL column /
 * expression; binding a JS `Date` through its CASE fails to serialise
 * ("Received an instance of Date"), so those call sites compute the timestamp
 * here instead.
 */
export function computeDueAt(region: Region, lastBattle: Date | null): Date {
  if (lastBattle === null) return new Date(0); // epoch: perpetually due
  const cadence = refreshCadenceMs(region);
  const now = Date.now();
  const age = now - lastBattle.getTime();
  const tier =
    ACTIVITY_THRESHOLDS.find(({ maxAgeMs }) => age < maxAgeMs) ??
    ACTIVITY_THRESHOLDS[ACTIVITY_THRESHOLDS.length - 1];
  return new Date(now + cadence[tier.bucket]);
}

/**
 * SQL CASE that resolves to the `ActivityBucket` string for a player row.
 * Use to GROUP BY bucket in reporting queries. Hidden test runs before
 * Unfetched so soft-deleted ghosts get pulled out cleanly instead of
 * piling up in the "Awaiting first snapshot" stat forever.
 */
export function activityBucketSql(
  lastBattle: AnyColumn,
  softDeleted: AnyColumn,
): SQL {
  const arms = ACTIVITY_THRESHOLDS.filter(({ maxAgeMs }) =>
    Number.isFinite(maxAgeMs),
  ).map(
    ({ bucket, maxAgeMs }) =>
      sql`WHEN ${lastBattle} > NOW() - ${interval(maxAgeMs)} THEN ${bucket}`,
  );
  const fallthrough = ACTIVITY_THRESHOLDS[ACTIVITY_THRESHOLDS.length - 1];
  return sql`CASE
    WHEN ${lastBattle} IS NULL AND ${softDeleted} IS NOT NULL THEN ${ActivityBucket.Hidden}
    WHEN ${lastBattle} IS NULL THEN ${ActivityBucket.Unfetched}
    ${sql.join(arms, sql` `)}
    ELSE ${fallthrough.bucket}
  END`;
}
