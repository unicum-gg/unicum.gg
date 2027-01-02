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
 * The tail was then stretched again, because the first tiering was sized
 * against a projection and Europe has since been walked in full. Measured on
 * the realm itself, 2027-01-02, against 231,509 living clans: the cadences of
 * 24h/2d/4d/14d ask for 60,357 reads a day, 2,515 an hour, and the rotation was
 * serving 588 an hour, so the realm answered for 1,521 of its 13,987 clans at
 * 30+ members inside their own day. One in nine. A cadence a realm cannot keep
 * is not a cadence, it is a column promising something nobody measured, which
 * is the same defect the flat floor had one design earlier and is why the
 * figures above had to be re-read rather than trusted.
 *
 * So the two longest tiers carry the cut, since they are where the reads buy
 * least: a 2-to-9 clan moves to ten days from four and a one-man clan to thirty
 * from a fortnight, which takes the demand to 41,453 a day, 1,727 an hour, a
 * 31% reduction that falls entirely on clans whose roster can barely move. The
 * two tiers a reader actually opens are untouched at 24h and 2d, deliberately:
 * the point of tiering was never to read less, it was to read the clans that
 * change, and trading a large clan's day away to buy a solo clan's fortnight
 * would undo the whole design.
 *
 * What that alone does NOT do is bring the demand under the drain, and saying
 * so is the honest half: 1,727 an hour against 588 served is still a rotation
 * losing ground, and the rest of the gap is the per-clan PORTAL cost rather
 * than the cadence (see `CLAN_PORTAL_CADENCE_MS`, which takes the realm from
 * 120,714 portal requests a day to 49,170, or 1.40 rps of a ~1 rps bucket to
 * 0.57). Judge the pair of them on clans past their own due date, never on a
 * bare age.
 */
import { type AnyColumn, type SQL, sql } from "drizzle-orm";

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
  [ClanSizeBucket.Small]: 10 * DAY_MS,
  [ClanSizeBucket.Solo]: 30 * DAY_MS,
  [ClanSizeBucket.Empty]: 60 * DAY_MS,
};

/**
 * How often the PORTAL half of a clan read is worth repeating, whatever the
 * clan's size.
 *
 * The rotation pays the portal twice per clan: `clanPortalLookup` inside
 * `getClansFullInfoBatch`, one request per clan, and `refreshClanEvents`, one
 * more. What the first of those buys is `languages` and the recruiting record,
 * which exist on the portal and nowhere else, and NEITHER is a figure with a
 * window: the clan page draws the language flags and the recruiting policy as
 * facts, with no date beside them, because neither moves. Re-reading them every
 * time the clan comes due was never justified by anything but the two calls
 * sitting in one function.
 *
 * Thirty days rather than "once and never again", which was the first shape of
 * this change and is the worse one: a clan that changes the language it
 * declares would have kept the old flag for the life of the row, and a flag
 * that can never be corrected is exactly the kind of quiet wrongness the
 * cadence is being repaired to avoid. A month is the longest gap that still
 * heals.
 */
export const CLAN_PORTAL_CADENCE_MS = 30 * DAY_MS;

/**
 * How often the rotation pulls a clan's recent-events feed, whatever its size.
 *
 * The second of the two portal requests a clan cost per cycle, and the larger
 * of them: 41,453 of the 49,170 a day Europe was left with after the lookup
 * moved to its own cadence. Unlike the lookup this one buys something a reader
 * SEES, so it is spaced rather than dropped, and three measurements decided the
 * spacing rather than taste.
 *
 * A render pulls nothing. `getClanEventsCached` refreshes on a page view only
 * through `/enqueue`, which needs a real browser (a crawler runs no JS), and
 * that path goes through the on-demand drain, which pulls the feed and stamps
 * this same column. So a clan somebody opens has its feed refreshed by the
 * opening, and LiveSync pushes it in. What the rotation's pull is for is the
 * clans nobody opens.
 *
 * It is NOT true that the big clans keep themselves warm that way, which is
 * what this was first reasoned from and what the measurement refuted. On Europe
 * 2027-01-02, clans whose feed was pulled more recently than their last full
 * refresh, which only a page view can do: 1,654 of 13,986 at 30+ members
 * (11.8%), 3,213 of 28,384 (11.3%), 8,815 of 104,539 (8.4%) and 2,951 of 84,600
 * (3.5%). Size predicts being read, weakly, and nine of ten large clans are
 * still on the rotation for their feed. So the cadence is a real trade rather
 * than a free one, and seven days is it: a clan's feed can be a week stale at
 * the instant somebody opens it, for the ten seconds before their own view
 * refreshes it.
 *
 * And it costs no discovery, which is the thing it looks like it should cost.
 * The feed's accounts go to `discoverPlayersBackground`, and so does the
 * ROSTER, which the rotation reads for every clan on the documented API through
 * `getClanMembersBatch` at no portal cost at all. A roster carries every member
 * where a feed carries only the movements, so the cheaper call is also the
 * better one for discovery.
 *
 * Steady state on Europe, with the size cadences capping it from below (a
 * 2-to-9 clan comes due every ten days, so its feed cannot be pulled weekly):
 * 1,998 a day at 30+ members, 4,055 at 10-29, 10,454 at 2-9 and 2,820 solo, so
 * 19,327 against 41,453, and 27,044 portal requests a day for the whole
 * rotation against the 120,714 it began the day with.
 */
export const CLAN_EVENTS_CADENCE_MS = 7 * DAY_MS;

/**
 * How long a clan with NO Global Map record waits before the rotation asks
 * about its Clan Wars again.
 *
 * The rotation's last per-clan call, and the one that buys least: one
 * `globalmap/claninfo` per clan per cycle, on the documented-API bucket the
 * snapshot pipeline holds continuously, which is the starving pattern this
 * project has already paid for twice. Measured on Europe 2027-01-02, clans
 * whose newest snapshot carries a Clan Wars battle or a province: 4,234 of
 * 13,986 at 30+ members (30.3%), 3,053 of 28,384 (10.8%), 2,589 of 104,539
 * (2.5%) and 747 of 84,600 (0.9%). **10,623 of 231,509, so 95.4% of those calls
 * come back empty.**
 *
 * A clan cannot be written off, which is why this is a cadence and not a flag:
 * a clan that has never fought on the map may start tomorrow. But one that has
 * never fought is overwhelmingly unlikely to have started since yesterday,
 * where one that HAS fought moves between any two reads, so the split is
 * between asking every cycle and asking every fortnight rather than between
 * asking and not.
 *
 * Steady state on Europe, with the size cadences capping it from below: about
 * 6,044 calls a day for the clans on the map and 12,583 for those off it, so
 * 18,627 against 41,452. That last figure is asserted rather than written here
 * alone, and the assertion earned its place immediately: this paragraph said
 * 18,628 until the test computed it.
 */
export const CLAN_GLOBAL_MAP_CADENCE_MS = 14 * DAY_MS;

/** The counters that say whether a clan has ever been on the Global Map. A
 * structural type, so this module stays free of every import. */
export type ClanGlobalMapRecord = {
  battlesT10: number;
  battlesT8: number;
  battlesT6: number;
  provinces: number;
};

/** Whether this record shows a clan that has fought on the map at all. */
export function isOnGlobalMap(record: ClanGlobalMapRecord): boolean {
  return (
    record.battlesT10 > 0 ||
    record.battlesT8 > 0 ||
    record.battlesT6 > 0 ||
    record.provinces > 0
  );
}

/**
 * When to ask about this clan's Clan Wars next, given what the realm just
 * answered, or NULL for "do not move the due date".
 *
 * Null in, null out, and that is the whole of why this function exists rather
 * than a ternary at the call site. `fetchClanGlobalMap` answers null for three
 * different things: a clan the endpoint has nothing for, a realm whose Global
 * Map is out (`callUnlessSourceDown` gates exactly that, since it answers
 * `SOURCE_NOT_AVAILABLE` realm-wide), and any thrown error. Reading that as "no
 * record" and pushing the due date out a fortnight would put a realm's ENTIRE
 * catalogue to sleep for two weeks on one outage, and the rotation would report
 * nothing wrong while doing it. An answer is required before the clock moves.
 *
 * A clan that IS on the map comes back due at once, so it keeps being read
 * every cycle: its Elo and its provinces move between any two reads, and it is
 * the 4.6% the call was always for.
 */
export function clanGlobalMapDueAt(
  record: ClanGlobalMapRecord | null,
  from = Date.now(),
): Date | null {
  if (record === null) return null;
  return new Date(from + (isOnGlobalMap(record) ? 0 : CLAN_GLOBAL_MAP_CADENCE_MS));
}

/**
 * Whether this clan's recent-events feed is due, given when it was last pulled.
 *
 * Null means never, which is due. That is 80,414 Europe rows, nearly all of
 * them written by the id-space walk, and a clan whose feed has never been
 * pulled shows an EMPTY one rather than a stale one, which is the state most
 * worth ending.
 */
export function isClanEventsDue(
  eventsRefreshedAt: Date | null,
  now = Date.now(),
): boolean {
  return (
    eventsRefreshedAt === null ||
    now - eventsRefreshedAt.getTime() >= CLAN_EVENTS_CADENCE_MS
  );
}

/**
 * Whether this clan's portal half is due, given when it was last read.
 *
 * Null means never, which is due: a clan the id-space walk wrote carries no
 * portal read at all (`refreshClansByIdsBatch` with `skipPortal` leaves both
 * columns untouched on purpose), and 83,380 clans landed that way on Europe in
 * the walk of 2027-01-02. Those have to reach the portal once or their flags
 * stay empty for good, which is why this cannot be keyed on the size bucket:
 * "large clans only" would leave the realm's whole tail language-less for ever.
 */
export function isClanPortalDue(
  portalRefreshedAt: Date | null,
  now = Date.now(),
): boolean {
  return (
    portalRefreshedAt === null ||
    now - portalRefreshedAt.getTime() >= CLAN_PORTAL_CADENCE_MS
  );
}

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

/**
 * The `WHEN ... THEN ...` arms every CASE below shares: one arm per bucket, in
 * the policy's own descending order, which is what makes the first matching arm
 * the right bucket. No `ELSE`, because the last arm is `>= 0` and a clan cannot
 * hold fewer members than none.
 *
 * The member counts are bound as parameters, so nothing here is string-built
 * SQL.
 */
function sizeCase(
  membersCount: AnyColumn | SQL,
  then: (bucket: ClanSizeBucket) => SQL,
): SQL {
  return sql.join(
    CLAN_BUCKETS_BY_SIZE.map(
      ({ bucket, minMembers }) =>
        sql`when ${membersCount} >= ${minMembers} then ${then(bucket)}`,
    ),
    sql` `,
  );
}

/**
 * The instant each clan is next due, as SQL.
 *
 * GENERATED from `CLAN_BUCKETS_BY_SIZE` and `CLAN_CADENCE_MS` rather than
 * written out beside them, so the thresholds have one definition. It lived in
 * `clan-backfill-cron` while the rotation was its only reader; the coverage page
 * reports the same rotation's health, and a second SQL-shaped copy of "how a
 * roster becomes a cadence" is a second answer waiting to disagree, which is the
 * lesson `buildPlayerMarkCounts` already carries.
 *
 * `coalesce(..., 'epoch')` is what carries the "never read" state the policy
 * deliberately has no bucket for: a clan reaches this table with a null
 * `last_refreshed_at` whenever something queued it without reading it, and the
 * epoch plus any cadence is still long past, so it sorts to the head of the
 * claim and is read once at full priority. Left as null it would sort LAST under
 * `ASC` (Postgres defaults to NULLS LAST) and a clan nobody had read yet would
 * be the final thing the realm ever read.
 *
 * The id-space walk no longer arrives that way, which is the point of it writing
 * rather than queueing: it stamps the clan as read, so the member count it just
 * learned schedules the first PORTAL read instead of the walk's output landing
 * at the head of the queue tens of thousands of clans deep. Measured after the
 * first full walk of Europe, 2027-01-02: 83,380 clans written, zero of them
 * left unread, and they come due by their own tier rather than in front of the
 * queue, 95 at 30+ members within the day against 60,777 one-man clans in a
 * fortnight, about 424 clans an hour of added steady-state demand.
 *
 * Returned PARENTHESISED, and that is not tidying. This resolves to a sum, and
 * `+` and `-` share a precedence and associate leftwards, so a caller writing
 * `NOW() - ${clanDueAtSql(...)}` without parentheses of its own gets
 * `(NOW() - coalesce(...)) + cadence`, which is a different number and still a
 * valid timestamp, so nothing fails and the figure is simply wrong. Measured
 * while checking this very move: the check query read a 60-day drift against the
 * hand-written SQL it replaced, which was two cadences of the empty bucket and
 * entirely the check's own missing parentheses.
 */
export function clanDueAtSql(
  lastRefreshedAt: AnyColumn | SQL,
  membersCount: AnyColumn | SQL,
): SQL {
  return sql`(coalesce(${lastRefreshedAt}, 'epoch') + (case ${sizeCase(
    membersCount,
    (bucket) => sql`make_interval(secs => ${CLAN_CADENCE_MS[bucket] / 1000})`,
  )} end))`;
}

/**
 * The clan's own cadence in seconds, generated from the same record
 * {@link clanDueAtSql} reads so the two cannot disagree about which bucket a
 * roster falls in.
 *
 * Each arm is cast, because the arms are bound parameters and
 * `EXTRACT(epoch FROM ...) / (case ... end)` over untyped ones leaves Postgres
 * with `numeric / unknown`, which has no operator (42883).
 */
export function clanCadenceSecsSql(membersCount: AnyColumn | SQL): SQL {
  return sql`(case ${sizeCase(
    membersCount,
    (bucket) => sql`${CLAN_CADENCE_MS[bucket] / 1000}::numeric`,
  )} end)`;
}

/**
 * SQL CASE that resolves to the `ClanSizeBucket` a clan falls in, for a
 * reporting query to GROUP BY. The JS twin of this is {@link clanSizeBucket},
 * and both read `CLAN_BUCKETS_BY_SIZE`.
 */
export function clanSizeBucketSql(membersCount: AnyColumn | SQL): SQL {
  return sql`(case ${sizeCase(
    membersCount,
    (bucket) => sql`${bucket}::text`,
  )} end)`;
}
