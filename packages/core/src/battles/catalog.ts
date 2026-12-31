import { sql, type SQL } from "drizzle-orm";
import type { Region } from "@unicum.gg/wargaming";
import {
  BattleCatalogSort,
  battleReplays,
  battlesByRegion,
  clansByRegion,
  loadoutPrivacy,
  playersByRegion,
  type TopBattle,
} from "@unicum.gg/shared";
import { storedScoreColumn } from "./catalog-score";
import { db } from "@unicum.gg/core/db";
import { resolvePlayerBadges } from "@unicum.gg/core/players/badges";
import {
  battleLevelParts,
  facetsFromRows,
  battleUpdate,
  lineFilterParts,
  type BattleFacet,
  type FacetRow,
  type PlayerBattleFacets,
  type PlayerBattleFilter,
} from "@unicum.gg/core/battles/filters";

/**
 * The replay catalogue: every `.wotreplay` we archived, ranked by what was done
 * in it or by date.
 *
 * A row IS a replay, so it is drawn from the player who recorded it (`replay_by`,
 * read from the file's own header): their vehicle, their figures, their result.
 * That is the one point of view a replay holds. It records what the server sent
 * that one client, with that client's own camera and aim, so another player's
 * view of the same battle is not in the file at all.
 *
 * A recorder who keeps their battle list to themselves is left out, with their
 * replays, and so is an account we do not track (it has no name to show). Only
 * the keys and the players are read here; the endpoint draws each battle
 * through the Battles tab's own reader.
 */

type BattlesTable = (typeof battlesByRegion)[Region];

/** One vehicle of the battle being read, inside the lateral below. */
const line = sql.raw("v");

/** The recording being read: one row of `battle_replays`, aliased `rr`. */
const recorder = sql.raw("rr.account_id");

/** Every recording joined to its battle: the catalogue's rows, one per file. */
function recordings(region: Region): SQL {
  const table = battlesByRegion[region];
  return sql`${battleReplays} rr
    JOIN ${table} ON ${table.arenaUniqueId} = rr.arena_unique_id
      AND ${table.startedAt} = rr.started_at`;
}

/** What a replay is ranked by, for the order asked for, from its recorder's
 * line. Recent orders by date and keeps the damage as its tie-break. */
function score(sort: BattleCatalogSort): SQL {
  const field = (name: string) => sql`coalesce((${line}->>${name})::int, 0)`;
  switch (sort) {
    case BattleCatalogSort.Assist:
      // What the post-battle panel calls assisted damage: by spotting, by
      // tracking and by stunning, together.
      return sql`(${field("radio")} + ${field("track")} + ${field("stun")})`;
    case BattleCatalogSort.Xp:
      return field("xp");
    case BattleCatalogSort.Kills:
      return field("kills");
    case BattleCatalogSort.Damage:
    case BattleCatalogSort.Recent:
    case BattleCatalogSort.Views:
    case BattleCatalogSort.Downloads:
      // The views and downloads rank on the recording itself (see the ORDER
      // BY); the damage still picks the line and breaks their ties.
      return field("damage");
  }
}

/**
 * What is decided by the RECORDING alone, never by a vehicle line.
 *
 * All three used to sit inside `eligibleLines`, which is the FROM of a subquery
 * over the battle's `vehicles`, so none of them could be evaluated before that
 * unpacking: the planner ran them in a correlated subplan, once per replay.
 * Measured on EU, 2026-12-29, over 2,234 replays: the joins cost 29ms and
 * adding the `EXISTS` over `jsonb_array_elements` took the count to 338ms,
 * because proving the recorder has a line meant unpacking all 27 vehicles of
 * every battle in the catalogue.
 *
 * **`player_ids` already holds that fact and already carries a GIN index**
 * (`<region>_battles_players_idx`), so the test is a lookup instead of a scan.
 * The two were checked against each other over the whole EU catalogue before
 * the swap rather than assumed equivalent: 2,234 rows either way and ZERO
 * disagreements. The count went from 310-746ms to 59-97ms for the same answer.
 *
 * Keep them here rather than in `eligibleLines`: a condition that does not read
 * `v` belongs where it can be applied first.
 */
function recorderConditions(region: Region): SQL[] {
  const table = battlesByRegion[region];
  const players = playersByRegion[region];
  return [
    sql`${recorder} = ANY(${table.playerIds})`,
    sql`EXISTS (SELECT 1 FROM ${players} p WHERE p.account_id = ${recorder})`,
    sql`NOT EXISTS (
      SELECT 1 FROM ${loadoutPrivacy} lp
      WHERE lp.wargaming_account = ${region} || '-' || ${recorder}::text
        AND lp.battles_hidden
    )`,
  ];
}

/** The recording-level conditions: this region, whether the recording may be
 * listed at all, and the filter's mode, map and update. */
function battleWhere(region: Region, filter: PlayerBattleFilter): SQL {
  const table = battlesByRegion[region];
  return sql.join(
    [
      sql`rr.region = ${region}`,
      ...recorderConditions(region),
      ...battleLevelParts(table, filter),
    ],
    sql` AND `,
  );
}

/**
 * Whether a filter narrows on a vehicle LINE, so the battle's `vehicles` has to
 * be unpacked for it.
 *
 * Without one, `battleWhere` already decides whether a recording belongs in the
 * answer and the unpacking proves nothing: it is the 309ms above, paid to
 * rediscover what `player_ids` just said. The catalogue's own first page and
 * every call that only wants the newest replays land here.
 */
function needsLines(region: Region, filter: PlayerBattleFilter): boolean {
  return lineFilterParts(battlesByRegion[region], line, filter).length > 0;
}

/**
 * The recorder's own line of the current battle, matching the filter's vehicle
 * and result. Written as the FROM of a subquery over the outer battle's
 * `vehicles`, so it yields one line or none.
 *
 * It carries only what reads `v`. Whether the recording may be listed at all is
 * `recorderConditions`, which `battleWhere` applies before any of this runs.
 */
function eligibleLines(region: Region, filter: PlayerBattleFilter): SQL {
  const table = battlesByRegion[region];
  const conditions = [
    sql`(${line}->>'account')::bigint = ${recorder}`,
    ...lineFilterParts(table, line, filter),
  ];
  return sql`jsonb_array_elements(${table.vehicles}) AS v
    WHERE ${line} ? 'account' AND ${sql.join(conditions, sql` AND `)}`;
}

type CatalogRow = {
  arena_unique_id: string;
  started_at: string | Date;
  account_id: string | number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  views: number | null;
  downloads: number | null;
  sort_rank: number | string | null;
};

/**
 * A catalogue row with what a POOLED catalogue needs on top of what a reader
 * sees: which realm it came from, and the figure it was ranked on.
 *
 * Both are carried because the pooled catalogue merges four realms' pages in
 * memory rather than in SQL: a battle lives in its own realm's table and is
 * read, linked and drawn through it, and the merge cannot put the four orders
 * back together without the number each row was ordered by. Neither reaches a
 * reader; the endpoint maps them away.
 */
export type CatalogBattle = TopBattle & {
  region: Region;
  /**
   * The order's own value, as a number whatever the order is.
   *
   * `recent` orders by a timestamp and the other five by a count, so this is
   * seconds since the epoch in the first case: a merge comparing a Date to a
   * damage figure would be comparing nothing, and a NaN sorts a realm's whole
   * page to one end in silence.
   */
  sortRank: number;
};

/** One page of the catalogue, as battle keys and the recorder of each. */
export async function catalogBattles(
  region: Region,
  filter: PlayerBattleFilter,
  sort: BattleCatalogSort,
  limit: number,
  offset: number,
): Promise<CatalogBattle[]> {
  const table = battlesByRegion[region];
  const players = playersByRegion[region];
  const clans = clansByRegion[region];
  // Three of the orders rank the RECORDING (its date, its views, its downloads)
  // and the other four rank the recorder's line, which used to decide whether
  // the lateral opened. It no longer does: a line's score is stored on the
  // recording now, so only a filter that narrows ON a line still needs it.
  const lines = needsLines(region, filter);
  const order =
    sort === BattleCatalogSort.Recent
      ? sql`${table.startedAt}`
      : sort === BattleCatalogSort.Views
        ? sql`rr.views`
        : sort === BattleCatalogSort.Downloads
          ? sql`rr.downloads`
          : lines
            ? sql`lead.score`
            : storedScoreColumn(sort);
  /**
   * The lateral is dropped when nothing in the answer depends on WHICH line the
   * recorder played, and that covers the catalogue's own default.
   *
   * Every column selected here belongs to the recording, the battle or the
   * player: not one of them is read off `lead`, and `lead.account_id` cannot
   * differ from `rr.account_id` because the subquery matches on exactly that.
   * So the lateral earned its place for two reasons, the score an order ranks on
   * and a filter that narrows on the line, and the first of those is now a
   * column on the recording (see `battleReplays.leadDamage`), which leaves the
   * filter alone. With neither it unpacks all 27 vehicles of every battle that
   * passed the WHERE to compute a number the ORDER BY then ignores.
   *
   * Measured on EU, 2026-12-29: 1,198ms median for the five newest replays
   * against 133ms for the count beside it, on the same 1,848 rows, because the
   * unpacking runs BEFORE the LIMIT and the ordering only needed `started_at`.
   * A recorder with several lines (Frontline respawns) still picks the best one
   * wherever that choice is visible, which is every order that ranks a line.
   */
  // The same order as a plain number, for a pooled catalogue to merge four
  // realms' pages on. `recent` orders by a timestamp, so it travels as epoch
  // seconds rather than as a date.
  const rank =
    sort === BattleCatalogSort.Recent
      ? sql`EXTRACT(epoch FROM ${table.startedAt})`
      : order;
  const lead =
    !lines
      ? {
          join: sql.empty(),
          account: sql`${recorder} AS account_id`,
          on: recorder,
        }
      : {
          join: sql`
    CROSS JOIN LATERAL (
      SELECT (${line}->>'account')::bigint AS account_id, ${score(sort)} AS score
      FROM ${eligibleLines(region, filter)}
      ORDER BY 2 DESC
      LIMIT 1
    ) lead`,
          account: sql`lead.account_id`,
          on: sql`lead.account_id`,
        };
  // The page is cut BEFORE the nickname and the clan are joined on, which is
  // the other half of the saving. Those two joins answered for every candidate
  // recording and the LIMIT then threw nearly all of it away: measured on EU
  // 2026-12-30, one page of twenty over 2,294 candidates touched 22,516 pages
  // in `eu_players` and `eu_clans` to decorate 20 rows. Nothing is lost by
  // cutting first, because `recorderConditions` already requires the recorder
  // to have a player row, so the join can only match what the page holds.
  //
  // The order travels as `sort_key` because the outer query cannot see `rr` or
  // `lead` any more, and the two orderings have to agree exactly or the page
  // comes back shuffled.
  const rows = (await db.execute(sql`
    WITH page AS (
      SELECT ${table.arenaUniqueId} AS arena_unique_id,
             ${table.startedAt} AS started_at,
             ${lead.account}, rr.views, rr.downloads,
             ${order} AS sort_key,
             ${rank} AS sort_rank
      FROM ${recordings(region)}${lead.join}
      WHERE ${battleWhere(region, filter)}
      ORDER BY ${order} DESC, ${table.startedAt} DESC
      LIMIT ${limit} OFFSET ${offset}
    )
    SELECT page.arena_unique_id, page.started_at, page.account_id,
           p.nickname, c.tag AS clan_tag, c.color AS clan_color,
           page.views, page.downloads, page.sort_rank
    FROM page
    JOIN ${players} p ON p.account_id = page.account_id
    LEFT JOIN ${clans} c ON c.id = p.clan_id
    ORDER BY page.sort_key DESC, page.started_at DESC
  `)) as unknown as CatalogRow[];
  if (rows.length === 0) return [];

  const badges = await resolvePlayerBadges(
    region,
    rows.map((row) => Number(row.account_id)),
  );
  return rows.map((row) => {
    const accountId = Number(row.account_id);
    const badge = badges.get(accountId);
    return {
      arenaUniqueId: row.arena_unique_id,
      startedAt: new Date(row.started_at),
      nickname: row.nickname,
      accountId,
      clanTag: row.clan_tag,
      clanColor: row.clan_color,
      isVerified: badge?.verified ?? false,
      isSupporter: badge?.supporter ?? false,
      twitchLogin: badge?.twitchLogin ?? null,
      tournamentWins: badge?.tournamentWins ?? 0,
      tournamentFeaturedWins: badge?.tournamentFeaturedWins ?? 0,
      tournamentBestTitle: badge?.tournamentBestTitle ?? null,
      onslaughtBestTier: badge?.onslaughtBestTier ?? null,
      onslaughtBestRank: badge?.onslaughtBestRank ?? null,
      onslaughtSeasons: badge?.onslaughtSeasons ?? 0,
      views: Number(row.views ?? 0),
      downloads: Number(row.downloads ?? 0),
      region,
      sortRank: Number(row.sort_rank ?? 0),
    } satisfies CatalogBattle;
  });
}

/** How many battles the catalogue holds under a filter, for the pager. */
export async function countCatalogBattles(
  region: Region,
  filter: PlayerBattleFilter,
): Promise<number> {
  const lineScope = needsLines(region, filter)
    ? sql` AND EXISTS (SELECT 1 FROM ${eligibleLines(region, filter)})`
    : sql.empty();
  const [row] = (await db.execute(sql`
    SELECT count(*)::int AS count FROM ${recordings(region)}
    WHERE ${battleWhere(region, filter)}${lineScope}
  `)) as unknown as { count: number }[];
  return row?.count ?? 0;
}

/**
 * What the catalogue's filters can offer, counted from each replay's recorder:
 * the modes and maps of the replays, the vehicles they were recorded in, and
 * how those battles ended for them.
 */
export async function catalogFacets(
  region: Region,
): Promise<PlayerBattleFacets> {
  const table = battlesByRegion[region];
  const own = sql`(SELECT ${line} FROM ${eligibleLines(region, {})} LIMIT 1)`;
  const rows = (await db.execute(sql`
    SELECT ${table.battleType} AS "battleType", ${table.mapName} AS map,
           (own.v->>'tank')::int AS tank, own.v->'tanks' AS lineup,
           (own.v->>'team')::int AS team, ${table.winnerTeam} AS winner
    FROM ${recordings(region)}
    CROSS JOIN LATERAL (SELECT ${own} AS v) own
    WHERE ${battleWhere(region, {})} AND own.v IS NOT NULL
  `)) as unknown as FacetRow[];
  return facetsFromRows(region, rows);
}

/** `2.4.1` against `2.3.10`, component by component, newest first. */
export function newestFirst(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * The game updates the catalogue holds battles from, newest first, counted.
 *
 * Read from the battles rather than from the client mirror: "the current
 * version" a reader asks for is the newest one replays exist for, so the day an
 * update lands the catalogue keeps showing the previous one until a battle of
 * the new one has been recorded, rather than an empty list.
 *
 * `filter` narrows the count to the battles a request is about (its version
 * ignored), which is what resolving "latest" needs: newest across the whole
 * catalogue, one training-room battle of a fresh update made the Random view
 * open on that update and on nothing at all. Without it, the facet the filter
 * bar lists.
 */
export async function catalogVersions(
  region: Region,
  filter: PlayerBattleFilter = {},
): Promise<BattleFacet<string>[]> {
  const table = battlesByRegion[region];
  const scope: PlayerBattleFilter = { ...filter, version: undefined };
  const lineScope = needsLines(region, scope)
    ? sql` AND EXISTS (SELECT 1 FROM ${eligibleLines(region, scope)})`
    : sql.empty();
  const rows = (await db.execute(sql`
    SELECT ${battleUpdate(table)} AS version, count(*)::int AS count
    FROM ${recordings(region)}
    WHERE ${battleWhere(region, scope)}${lineScope}
    GROUP BY 1
  `)) as unknown as { version: string | null; count: number }[];
  return rows
    .filter(
      (row): row is { version: string; count: number } => row.version !== null,
    )
    .map((row) => ({ value: row.version, count: row.count }))
    .sort((a, b) => newestFirst(a.value, b.value));
}
