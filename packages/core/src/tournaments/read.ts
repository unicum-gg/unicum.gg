import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { perRegion } from "@unicum.gg/core/db/prepared";
import { resolveArenaRefs } from "@unicum.gg/core/wargaming/wot/maps";
import { getClanIdByAddress } from "@unicum.gg/core/clans/address";
import type { MapMarker, MapPoi } from "@unicum.gg/shared";
import {
  resolveAccountClans,
  readTeamClans,
  type TeamClan,
} from "./clans";
import { sanitizeTournamentHtml } from "./sanitize";
import { isArchived } from "./archived";
import {
  TournamentRangeColumn,
  TournamentShow,
  TournamentSortBy,
  TournamentSortDir,
  tournamentStatusesFor,
} from "@unicum.gg/shared";
export {
  TournamentRangeColumn,
  TournamentShow,
  TournamentSortBy,
  TournamentSortDir,
} from "@unicum.gg/shared";
import {
  clanMembersByRegion,
  clansByRegion,
  playersByRegion,
  tournamentGroupsByRegion,
  tournamentMatchesByRegion,
  tournamentStagesByRegion,
  tournamentStandingsByRegion,
  tournamentTeamPlayersByRegion,
  tournamentTeamsByRegion,
  tournamentsByRegion,
} from "@unicum.gg/shared";
import type {
  BracketType,
  Region,
  TournamentGameMode,
  TournamentStatus,
  TournamentTeamStatus,
} from "@unicum.gg/wargaming";

/**
 * Reads over the tournament mirror. Everything here is a plain indexed query
 * against our own tables: the tournament system is never called on a page view,
 * so a reader never waits on Wargaming and a settled bracket costs the same
 * whether it is from last night or from 2018.
 *
 * The status/mode/bracket columns are stored as the source's own text codes, so
 * they read back as plain strings and are re-narrowed to their enums here. They
 * are only ever written from those enums, and narrowing at this boundary is what
 * keeps the documented value set intact instead of widening the whole public API
 * to `string`.
 */

export type TournamentListItem = {
  id: number;
  title: string;
  status: TournamentStatus;
  gameModes: TournamentGameMode[];
  tierFrom: number | null;
  tierTo: number | null;
  minPlayersInTeam: number;
  maxPlayersInTeam: number;
  confirmedTeams: number;
  startAt: Date;
  endAt: Date;
  registrationTill: Date | null;
  prize: string | null;
  logoUrl: string | null;
  isFeatured: boolean;
};

/** The discrete values the catalogue holds, for the chip rows to offer. Derived
 * from what the realm actually has rather than listed, so a battle type
 * Wargaming adds appears on its own and one that stops running stops being
 * offered. */
export type TournamentFacetOptions = {
  modes: TournamentGameMode[];
  sizes: number[];
  tiers: number[];
  hasFeatured: boolean;
};

export type TournamentList = {
  results: TournamentListItem[];
  totalCount: number;
  /** The chip options, counted over the SLICE rather than over the page: a
   * reader on page 7 must be offered the same battle types as on page 1, and
   * options derived from fifty rows would change under them as they page. */
  facets: TournamentFacetOptions;
  /**
   * Every tournament the realm holds, whatever is being filtered.
   *
   * It is what the page-range guard has to be judged against, and getting that
   * wrong shipped a live 404: the guard was reading `totalCount`, which is the
   * SLICE, so on Europe the server knew six pages of open tournaments and
   * answered 404 to `?show=all&page=7` before the browser could fetch the
   * other 266. The slice a reader is in is theirs to change from the browser;
   * what bounds the addresses that exist is the catalogue.
   */
  catalogueCount: number;
  /**
   * The slice the realm should open on, which is not a constant.
   *
   * China holds 1,308 tournaments and not one in any of the five live statuses,
   * so a board defaulting to Open opened on a tab matching nothing over a full
   * archive sitting one click away. The browser used to work this out from the
   * rows it had been handed; once the server pages the list, the rows on screen
   * no longer answer it.
   */
  opensOn: TournamentShow;
};

export type TournamentListQuery = {
  show?: TournamentShow;
  /** One exact lifecycle status, for a caller that wants precisely one. Applied
   * on top of `show`, so the two narrow rather than fight. */
  status?: string;
  /** Free text over the title and the prize. NOT over the battle type names:
   * those are rendered in the reader's own language from a catalogue the
   * database has never seen, so a `WHERE` could only ever match English. The
   * mode chips are what answers that question, and they answer it in every
   * language. */
  q?: string;
  modes?: TournamentGameMode[];
  sizes?: number[];
  tiers?: number[];
  featured?: boolean;
  rangeColumn?: TournamentRangeColumn;
  rangeMin?: number;
  rangeMax?: number;
  sort?: TournamentSortBy;
  dir?: TournamentSortDir;
  limit?: number;
  offset?: number;
};

const LIST_COLUMNS = (region: Region) => {
  const t = tournamentsByRegion[region];
  return {
    id: t.id,
    title: t.title,
    status: t.status,
    gameModes: t.gameModes,
    tierFrom: t.tierFrom,
    tierTo: t.tierTo,
    minPlayersInTeam: t.minPlayersInTeam,
    maxPlayersInTeam: t.maxPlayersInTeam,
    confirmedTeams: t.confirmedTeams,
    startAt: t.startAt,
    endAt: t.endAt,
    registrationTill: t.registrationTill,
    prize: t.prize,
    logoUrl: t.logoUrl,
    isFeatured: t.isFeatured,
  };
};

/** A literal array for a parameterised `ARRAY[...]`, so a selection reaches
 * Postgres as bound values rather than as interpolated text. */
function arrayOf(values: readonly (string | number)[], type: string): SQL {
  return sql`ARRAY[${sql.join(
    values.map((v) => sql`${v}`),
    sql`, `,
  )}]::${sql.raw(type)}`;
}

export async function listTournaments(
  region: Region,
  query: TournamentListQuery = {},
): Promise<TournamentList> {
  const t = tournamentsByRegion[region];

  // Which slice this realm is worth opening on, asked of the whole catalogue
  // and asked FIRST, because it is also the default slice. A caller naming no
  // slice wants the useful one rather than the whole archive by date, and on a
  // realm whose tournaments have all settled "the useful one" is not Open:
  // China holds 1,308 and not a single one in any live status, so a constant
  // default answered with an empty list over a full archive. One EXISTS on an
  // indexed column, so the serialisation it costs is nothing.
  const [openRow] = (await db.execute(sql`
    SELECT EXISTS (
      SELECT 1 FROM ${t}
      WHERE ${inArray(t.status, tournamentStatusesFor(TournamentShow.Open) ?? [])}
    ) AS any_open
  `)) as unknown as Array<{ any_open: boolean }>;
  const opensOn = openRow?.any_open ? TournamentShow.Open : TournamentShow.All;

  const {
    show = opensOn,
    status,
    q,
    modes,
    sizes,
    tiers,
    featured,
    rangeColumn,
    rangeMin,
    rangeMax,
    sort,
    dir = TournamentSortDir.Desc,
    limit = 50,
    offset = 0,
  } = query;

  // A one-sided band names a single tier, which is how the catalogue stores a
  // one-tier tournament; a band with neither end is null here and so matches no
  // tier at all, exactly as `tournamentTiers` returns an empty list for it.
  const lo = sql`LEAST(COALESCE(${t.tierFrom}, ${t.tierTo}), COALESCE(${t.tierTo}, ${t.tierFrom}))`;
  const hi = sql`GREATEST(COALESCE(${t.tierFrom}, ${t.tierTo}), COALESCE(${t.tierTo}, ${t.tierFrom}))`;

  // The slice alone, which is what the chip options are counted over: a reader
  // picking a battle type must not make the other battle types disappear from
  // the row they are picking in.
  const statuses = tournamentStatusesFor(show);
  const sliceParts: SQL[] = [];
  if (statuses) sliceParts.push(inArray(t.status, statuses));
  if (status) sliceParts.push(sql`${t.status} = ${status}`);
  const slice = sliceParts.length ? and(...sliceParts) : undefined;

  const parts: SQL[] = [...sliceParts];
  if (q?.trim()) {
    const like = `%${q.trim()}%`;
    parts.push(sql`(${t.title} ILIKE ${like} OR ${t.prize} ILIKE ${like})`);
  }
  if (modes?.length) {
    parts.push(sql`${t.gameModes} && ${arrayOf(modes, "text[]")}`);
  }
  if (sizes?.length) {
    parts.push(sql`${t.minPlayersInTeam} = ANY(${arrayOf(sizes, "int[]")})`);
  }
  if (tiers?.length) {
    parts.push(
      sql`EXISTS (SELECT 1 FROM unnest(${arrayOf(tiers, "int[]")}) AS tier
                  WHERE tier BETWEEN ${lo} AND ${hi})`,
    );
  }
  if (featured) parts.push(sql`${t.isFeatured} = true`);
  if (rangeColumn && (rangeMin !== undefined || rangeMax !== undefined)) {
    const column = {
      [TournamentRangeColumn.Teams]: sql`${t.confirmedTeams}`,
      // The band's floor, which is what decides whether a tournament is within
      // reach, and the value the board's own column sorts on.
      [TournamentRangeColumn.Tier]: sql`COALESCE(${t.tierFrom}, ${t.tierTo})`,
      [TournamentRangeColumn.Format]: sql`${t.minPlayersInTeam}`,
    }[rangeColumn];
    if (rangeMin !== undefined) parts.push(sql`${column} >= ${rangeMin}`);
    if (rangeMax !== undefined) parts.push(sql`${column} <= ${rangeMax}`);
  }
  const where = parts.length ? and(...parts) : undefined;

  const sortValue = {
    [TournamentSortBy.Date]: sql`${t.startAt}`,
    [TournamentSortBy.Title]: sql`LOWER(${t.title})`,
    [TournamentSortBy.Tier]: sql`COALESCE(${t.tierFrom}, ${t.tierTo}, -1)`,
    [TournamentSortBy.Format]: sql`${t.minPlayersInTeam}`,
    [TournamentSortBy.Teams]: sql`${t.confirmedTeams}`,
  };
  // Ties fall back to newest first, so sorting by a coarse column (tier,
  // format) still reads chronologically inside each band, and so that a page
  // boundary lands in the same place on every request: an ORDER BY that does
  // not fully determine the order can hand the same row to two pages.
  const order = sort
    ? sql`${sortValue[sort]} ${sql.raw(dir === TournamentSortDir.Asc ? "ASC" : "DESC")} NULLS LAST, ${t.startAt} DESC`
    : sql`${t.startAt} DESC`;

  const [rows, [total], [whole], [facetRow]] = await Promise.all([
    db
      .select(LIST_COLUMNS(region))
      .from(t)
      .where(where)
      .orderBy(order)
      .limit(limit)
      .offset(offset),
    db.select({ n: sql<number>`count(*)::int` }).from(t).where(where),
    db.select({ n: sql<number>`count(*)::int` }).from(t),
    db.execute(sql`
      WITH scoped AS (
        SELECT ${t.gameModes} AS game_modes,
               ${t.minPlayersInTeam} AS size,
               ${lo} AS lo,
               ${hi} AS hi,
               ${t.isFeatured} AS is_featured
        FROM ${t}
        ${slice ? sql`WHERE ${slice}` : sql``}
      )
      SELECT
        (SELECT COALESCE(array_agg(DISTINCT m ORDER BY m), '{}')
           FROM scoped, unnest(scoped.game_modes) AS m) AS modes,
        (SELECT COALESCE(array_agg(DISTINCT size ORDER BY size), '{}')
           FROM scoped) AS sizes,
        (SELECT COALESCE(array_agg(DISTINCT tier ORDER BY tier), '{}')
           FROM scoped, generate_series(scoped.lo, scoped.hi) AS tier) AS tiers,
        (SELECT COALESCE(bool_or(is_featured), false) FROM scoped) AS has_featured
    `) as unknown as Promise<
      Array<{
        modes: string[];
        sizes: number[];
        tiers: number[];
        has_featured: boolean;
      }>
    >,
  ]);

  return {
    results: rows.map((r) => ({
      ...r,
      status: r.status as TournamentStatus,
      gameModes: (r.gameModes ?? []) as TournamentGameMode[],
    })),
    totalCount: total?.n ?? 0,
    catalogueCount: whole?.n ?? 0,
    facets: {
      modes: (facetRow?.modes ?? []) as TournamentGameMode[],
      sizes: facetRow?.sizes ?? [],
      tiers: facetRow?.tiers ?? [],
      hasFeatured: facetRow?.has_featured ?? false,
    },
    opensOn,
  };
}

export type TournamentTeamEntry = {
  id: number;
  title: string;
  status: TournamentTeamStatus;
  ownerAccountId: number | null;
  playersCount: number;
  players: { accountId: number; nickname: string; role: string }[];
  /**
   * How the roster rates, as a plain mean over the members we have sampled.
   *
   * Plain and not battle-weighted on purpose: the question a captain asks of an
   * opponent's line-up is how strong the players are, and weighting by battles
   * would let one veteran with fifty thousand games speak for the whole team.
   *
   * `ratedPlayers` is the denominator, and it is published rather than folded
   * away: a tournament roster can name accounts our coverage has never reached,
   * and an average over three of eight is a different claim from one over eight.
   */
  ratedPlayers: number;
  avgWn8: number | null;
  avgWnx: number | null;
  /**
   * The same means over the trailing 30 days, and how many of the roster have
   * played in it.
   *
   * A career rating says who these players have been; a tournament is about to
   * be played tonight. The two diverge hard on exactly the accounts a scout
   * cares about, a returning veteran and a player on a run, so the recent
   * window is published beside the lifetime one rather than replacing it.
   * Counted over the players with recent battles only, so a roster where two of
   * seven still play does not report a team average built from two people
   * without saying so.
   */
  rated30dPlayers: number;
  avgWn830d: number | null;
  avgWnx30d: number | null;
  /** The clan this team fielded, when enough of its roster shared one on the
   * day. Null for a mixed team and for one we cannot resolve. */
  clan: TeamClan | null;
  /** Mean win rate as a FRACTION (0.54, not 54), matching the players table and
   * what `winrateColor` brackets on. */
  avgWinrate: number | null;
};

export type TournamentBracketMatch = {
  uuid: string;
  stageId: number;
  groupId: number;
  state: string;
  round: number;
  position: number;
  team1Id: number | null;
  team2Id: number | null;
  winnerTeamId: number | null;
  winsTeam1: number | null;
  winsTeam2: number | null;
  maps: string | null;
  startAt: Date | null;
  nextMatchForWinner: string | null;
};

export type TournamentBracketGroup = {
  id: number;
  order: number;
  state: string;
  teamsCount: number;
  matches: TournamentBracketMatch[];
  standings: {
    teamId: number;
    position: number | null;
    seed: number | null;
    wins: number;
    losses: number;
    draws: number;
    points: number | null;
  }[];
};

export type TournamentBracketStage = {
  id: number;
  title: string;
  bracketType: BracketType;
  winnersPerGroup: number;
  startAt: Date | null;
  groups: TournamentBracketGroup[];
};

export type TournamentDetailRecord = {
  id: number;
  title: string;
  description: string;
  status: TournamentStatus;
  gameModes: TournamentGameMode[];
  tierFrom: number | null;
  tierTo: number | null;
  minPlayersInTeam: number;
  maxPlayersInTeam: number;
  confirmedTeams: number;
  /** The field's cap, when the format sets one. `confirmedTeams` alone says how
   * many entered, never how many it takes. */
  teamsLimit: number | null;
  startAt: Date;
  endAt: Date;
  registrationFrom: Date | null;
  registrationTill: Date | null;
  prize: string | null;
  /**
   * The sessions the tournament is played in: a title and a start.
   *
   * The title is the game SERVER ("EU 2"), which is what Wargaming's own page
   * labels "Server" and the one practical detail a captain needs on the night.
   * We stored it and never served it.
   */
  schedule: { title: string; startAt: string }[];
  prizeTiers: { title: string; order: number; prizes: string[] }[];
  rules: { title: string; description: string; order: number }[];
  /**
   * The maps this tournament is played on, resolved against the map catalogue so
   * the page can link them AND draw where each side starts. The spawns are for
   * this tournament's own battle type, since a map's two sides sit somewhere
   * different in Encounter than in Assault.
   *
   * An arena the catalogue does not know keeps its raw id, with no link and no
   * geometry.
   */
  mapPool: {
    arenaId: string;
    slug: string | null;
    name: string | null;
    minimapUrl: string | null;
    spawns: { team1: MapMarker[]; team2: MapMarker[] };
    bases: { team1: MapMarker[]; team2: MapMarker[] };
    /** The point both sides fight over, on the modes that have one. */
    controlPoint: MapMarker | null;
    /** Onslaught's posts. Empty on every random-battle mode. */
    pointsOfInterest: MapPoi[];
    /** Play area in metres, which a point's capture radius is drawn against. */
    widthMeters: number;
    heightMeters: number;
  }[];
  totalLevelFrom: number | null;
  totalLevelTo: number | null;
  logoUrl: string | null;
  teams: TournamentTeamEntry[];
  stages: TournamentBracketStage[];
  /**
   * When this copy was last read from Wargaming.
   *
   * `detailSyncedAt` is the one that describes what the page draws, since it is
   * stamped by the pass that rewrites the bracket, the rosters and the
   * standings. It falls back to the catalogue sweep for the window where the
   * two disagree: a status change CLEARS the detail stamp on purpose, to put the
   * tournament back in front of the mirror, so between that sweep and the
   * re-read there is no detail stamp to report and the sweep is the only thing
   * we can honestly date.
   */
  mirroredAt: Date;
};

/**
 * One tournament with everything under it: its rosters and its whole bracket.
 *
 * Assembled in five queries regardless of size (the tournament, its teams, their
 * rosters, its bracket, its tables) and stitched in memory, rather than one
 * query per stage or per group. A tournament is small (the largest here is a few
 * hundred rows) and the shape is a tree, so the fan-out belongs in code, not in
 * round trips.
 */
/**
 * Just the tournament's own row, for the callers that print a few scalars.
 *
 * The OG cards asked `getTournament` for a title, a status and four figures,
 * which assembled every team, every roster, the whole bracket, the map pool and
 * the clan attribution, then threw all of it away. On a fifty-team championship
 * that is the entire draw built per link unfurl.
 */
export async function getTournamentRow(region: Region, tournamentId: number) {
  const t = tournamentsByRegion[region];
  const [row] = await db.select().from(t).where(eq(t.id, tournamentId)).limit(1);
  return row ?? null;
}

export async function getTournament(
  region: Region,
  tournamentId: number,
): Promise<TournamentDetailRecord | null> {
  const t = tournamentsByRegion[region];
  const [row] = await db.select().from(t).where(eq(t.id, tournamentId)).limit(1);
  if (!row) return null;

  const teamsTable = tournamentTeamsByRegion[region];
  const playersTable = tournamentTeamPlayersByRegion[region];
  const stagesTable = tournamentStagesByRegion[region];
  const groupsTable = tournamentGroupsByRegion[region];
  const matchesTable = tournamentMatchesByRegion[region];
  const standingsTable = tournamentStandingsByRegion[region];

  const accounts = playersByRegion[region];
  // The window columns are only rewritten when the account plays, so "has
  // battles in its 30-day columns" is not "played in the last 30 days".
  const playedInWindow = sql`${accounts.battles30d} > 0 AND ${accounts.lastBattleAt} >= now() - interval '30 days'`;

  const arenaIds = row.mapPool ?? [];
  const [
    mapRefs,
    teamRows,
    playerRows,
    ratingRows,
    stageRows,
    groupRows,
    matchRows,
    standingRows,
  ] = await Promise.all([
      // The tournament's own battle type decides which spawns come back. A
      // tournament with several is read on its first, which is the one its
      // pool was built for.
      resolveArenaRefs(region, arenaIds, (row.gameModes ?? [])[0]),
      db
        .select()
        .from(teamsTable)
        .where(eq(teamsTable.tournamentId, tournamentId))
        .orderBy(asc(teamsTable.title)),
      db
        .select()
        .from(playersTable)
        .where(eq(playersTable.tournamentId, tournamentId)),
      // One grouped aggregate for the whole tournament, not the per-team roster
      // join `getTeamRoster` does: this returns one row per team whatever the
      // size of the draw, so a fifty-team championship costs the same read as a
      // four-team cup. Cast to float8 because `avg()` over an integer column
      // comes back as numeric, which the driver would hand us as a string.
      db
        .select({
          teamId: playersTable.teamId,
          ratedPlayers: sql<number>`count(${accounts.wn8})::int`,
          avgWn8: sql<number | null>`avg(${accounts.wn8})::float8`,
          avgWnx: sql<number | null>`avg(${accounts.wnx})::float8`,
          avgWinrate: sql<number | null>`avg(${accounts.winrate})::float8`,
          // The same averages over the trailing 30 days, which is the number
          // that matters for a tournament about to be played: a lifetime rating
          // is a career, and a roster is picked on who is playing well now.
          // Only players with recent battles count, since a 30-day rating on an
          // account that did not play the window is either absent or a stale
          // reading of a player who is not in form, and either way it is not
          // evidence about tonight.
          rated30dPlayers: sql<number>`count(${accounts.wn830d}) filter (where ${playedInWindow})::int`,
          avgWn830d: sql<number | null>`avg(${accounts.wn830d}) filter (where ${playedInWindow})::float8`,
          avgWnx30d: sql<number | null>`avg(${accounts.wnx30d}) filter (where ${playedInWindow})::float8`,
        })
        .from(playersTable)
        .innerJoin(accounts, eq(accounts.accountId, playersTable.accountId))
        .where(eq(playersTable.tournamentId, tournamentId))
        .groupBy(playersTable.teamId),
      db
        .select()
        .from(stagesTable)
        .where(eq(stagesTable.tournamentId, tournamentId))
        .orderBy(asc(stagesTable.startAt)),
      db
        .select()
        .from(groupsTable)
        .where(eq(groupsTable.tournamentId, tournamentId))
        .orderBy(asc(groupsTable.order)),
      db
        .select()
        .from(matchesTable)
        .where(eq(matchesTable.tournamentId, tournamentId))
        .orderBy(asc(matchesTable.round), asc(matchesTable.position)),
      db
        .select()
        .from(standingsTable)
        .where(eq(standingsTable.tournamentId, tournamentId))
        .orderBy(asc(standingsTable.position)),
    ]);

  const rostersByTeam = new Map<number, TournamentTeamEntry["players"]>();
  for (const p of playerRows) {
    const list = rostersByTeam.get(Number(p.teamId)) ?? [];
    list.push({
      accountId: Number(p.accountId),
      nickname: p.nickname,
      role: p.role,
    });
    rostersByTeam.set(Number(p.teamId), list);
  }

  // Read, not recomputed: the attribution was written by the mirror when the
  // tournament settled, and walking the clan history again on every page view
  // is what migration 0094 added the column to avoid.
  const teamClans = await readTeamClans(region, tournamentId);

  const ratingsByTeam = new Map(
    ratingRows.map((r) => [
      Number(r.teamId),
      {
        ratedPlayers: r.ratedPlayers,
        avgWn8: r.avgWn8 === null ? null : Number(r.avgWn8),
        avgWnx: r.avgWnx === null ? null : Number(r.avgWnx),
        avgWinrate: r.avgWinrate === null ? null : Number(r.avgWinrate),
        rated30dPlayers: r.rated30dPlayers,
        avgWn830d: r.avgWn830d === null ? null : Number(r.avgWn830d),
        avgWnx30d: r.avgWnx30d === null ? null : Number(r.avgWnx30d),
      },
    ]),
  );

  const matchesByGroup = new Map<number, TournamentBracketMatch[]>();
  for (const m of matchRows) {
    const list = matchesByGroup.get(Number(m.groupId)) ?? [];
    list.push({
      uuid: m.uuid,
      stageId: Number(m.stageId),
      groupId: Number(m.groupId),
      state: m.state,
      round: m.round,
      position: m.position,
      team1Id: m.team1Id === null ? null : Number(m.team1Id),
      team2Id: m.team2Id === null ? null : Number(m.team2Id),
      winnerTeamId: m.winnerTeamId === null ? null : Number(m.winnerTeamId),
      winsTeam1: m.winsTeam1,
      winsTeam2: m.winsTeam2,
      maps: m.maps,
      startAt: m.startAt,
      nextMatchForWinner: m.nextMatchForWinner,
    });
    matchesByGroup.set(Number(m.groupId), list);
  }

  const standingsByGroup = new Map<number, TournamentBracketGroup["standings"]>();
  for (const s of standingRows) {
    const list = standingsByGroup.get(Number(s.groupId)) ?? [];
    list.push({
      teamId: Number(s.teamId),
      position: s.position,
      seed: s.seed,
      wins: s.wins,
      losses: s.losses,
      draws: s.draws,
      points: s.points,
    });
    standingsByGroup.set(Number(s.groupId), list);
  }

  const groupsByStage = new Map<number, TournamentBracketGroup[]>();
  for (const g of groupRows) {
    const list = groupsByStage.get(Number(g.stageId)) ?? [];
    list.push({
      id: Number(g.id),
      order: g.order,
      state: g.state,
      teamsCount: g.teamsCount,
      matches: matchesByGroup.get(Number(g.id)) ?? [],
      standings: standingsByGroup.get(Number(g.id)) ?? [],
    });
    groupsByStage.set(Number(g.stageId), list);
  }

  return {
    id: Number(row.id),
    title: row.title,
    // Organiser-authored markup, sanitized on the way out so nothing downstream
    // has to decide whether it can be trusted.
    description: sanitizeTournamentHtml(row.description),
    status: row.status as TournamentStatus,
    gameModes: (row.gameModes ?? []) as TournamentGameMode[],
    tierFrom: row.tierFrom,
    tierTo: row.tierTo,
    minPlayersInTeam: row.minPlayersInTeam,
    maxPlayersInTeam: row.maxPlayersInTeam,
    confirmedTeams: row.confirmedTeams,
    teamsLimit: row.teamsLimit,
    schedule: row.schedule ?? [],
    startAt: row.startAt,
    endAt: row.endAt,
    registrationFrom: row.registrationFrom,
    registrationTill: row.registrationTill,
    prize: row.prize,
    prizeTiers: row.prizeTiers ?? [],
    rules: (row.rules ?? []).map((section) => ({
      ...section,
      description: sanitizeTournamentHtml(section.description),
    })),
    mapPool: arenaIds.map((arenaId) => {
      const ref = mapRefs.get(arenaId);
      return {
        arenaId,
        slug: ref?.slug ?? null,
        name: ref?.name ?? null,
        minimapUrl: ref?.minimapUrl ?? null,
        spawns: ref?.spawns ?? { team1: [], team2: [] },
        bases: ref?.bases ?? { team1: [], team2: [] },
        controlPoint: ref?.controlPoint ?? null,
        pointsOfInterest: ref?.pointsOfInterest ?? [],
        widthMeters: ref?.widthMeters ?? 0,
        heightMeters: ref?.heightMeters ?? 0,
      };
    }),
    totalLevelFrom: row.totalLevelFrom,
    totalLevelTo: row.totalLevelTo,
    logoUrl: row.logoUrl,
    teams: teamRows.map((team) => {
      const rating = ratingsByTeam.get(Number(team.id));
      return {
        id: Number(team.id),
        title: team.title,
        status: team.status as TournamentTeamStatus,
        ownerAccountId:
          team.ownerAccountId === null ? null : Number(team.ownerAccountId),
        playersCount: team.playersCount,
        players: rostersByTeam.get(Number(team.id)) ?? [],
        ratedPlayers: rating?.ratedPlayers ?? 0,
        avgWn8: rating?.avgWn8 ?? null,
        avgWnx: rating?.avgWnx ?? null,
        avgWinrate: rating?.avgWinrate ?? null,
        rated30dPlayers: rating?.rated30dPlayers ?? 0,
        avgWn830d: rating?.avgWn830d ?? null,
        avgWnx30d: rating?.avgWnx30d ?? null,
        clan: teamClans.get(Number(team.id)) ?? null,
      };
    }),
    stages: stageRows.map((stage) => ({
      id: Number(stage.id),
      title: stage.title,
      bracketType: stage.bracketType as BracketType,
      winnersPerGroup: stage.winnersPerGroup,
      startAt: stage.startAt,
      groups: groupsByStage.get(Number(stage.id)) ?? [],
    })),
    mirroredAt: row.detailSyncedAt ?? row.syncedAt,
  };
}

/** One tournament a player entered, with how their team finished. */
export type PlayerTournamentEntry = {
  tournamentId: number;
  title: string;
  status: TournamentStatus;
  gameModes: TournamentGameMode[];
  tierFrom: number | null;
  tierTo: number | null;
  /** Roster bounds, which is how a tournament's format reads (7v7, 1v1). */
  minPlayersInTeam: number;
  maxPlayersInTeam: number;
  startAt: Date;
  prize: string | null;
  /** The organiser's logo, and Wargaming's own editorial flag. Both identify a
   * tournament at a glance, which is what a list of a hundred entries needs. */
  logoUrl: string | null;
  isFeatured: boolean;
  teamId: number;
  teamTitle: string;
  teamStatus: TournamentTeamStatus;
  /** Whether this player registered the team. */
  isCaptain: boolean;
  /**
   * Where the team finished IN THE TOURNAMENT, by the same rule the bracket
   * page draws and the winner's crest is awarded on, and written as a ranking
   * is written, so a tie takes its best place.
   *
   * Null when the tournament placed nothing on it: a team knocked out in the
   * pools, a team that never got past registration, and every team in a
   * double-elimination bracket, which records no placement at all.
   */
  finalPlace: number | null;
  /**
   * The best place reached in any one group, for a team the tournament never
   * placed: a pool won, a qualifier topped. Null when the team HAS a final
   * place, so the two are never both shown, and null as well for a settled
   * tournament whose brackets have not been read yet, where "no final place"
   * would be a guess rather than an answer.
   */
  groupPlace: number | null;
};

/**
 * Someone this player has shared a tournament roster with.
 *
 * A question only this mirror can answer. Wargaming's tournament system is
 * addressable from the tournament's side alone, so "who does this player
 * compete with" exists nowhere upstream: it falls out of the rosters, which
 * carry account ids, once they are all in one place.
 */
export type PlayerTournamentTeammate = {
  accountId: number;
  /**
   * The teammate's name as it stands now, so the row links to a profile that
   * still resolves. Falls back to the name they last carried on a shared
   * roster, for an account we never tracked.
   */
  nickname: string;
  clanTag: string | null;
  clanColor: string | null;
  /** The winner's crest, so a teammate is named the same way here as in every
   * other list. The auth-backed badges are attached at the API boundary. */
  tournamentWins: number;
  tournamentFeaturedWins: number;
  tournamentBestTitle: string | null;
  isVerified?: boolean;
  isSupporter?: boolean;
  twitchLogin?: string | null;
  /** Tournaments the two entered on the same team. */
  together: number;
  /** The most recent of those, which is what separates a current teammate from
   * one somebody played beside years ago. */
  lastAt: Date;
};

export type PlayerTournamentRecord = {
  accountId: number;
  nickname: string;
  entries: PlayerTournamentEntry[];
  /** Entries whose team finished first in one of the tournament's brackets. */
  wins: number;
  /** Most-played-with first. Bounded, since the tail of a regular's list is
   * everyone they ever shared one roster with. */
  teammates: PlayerTournamentTeammate[];
};

/** How many teammates the tab shows. Past this the list stops being "who do you
 * play with" and becomes a directory of everyone met once. */
const TEAMMATE_LIMIT = 24;

/**
 * Whether a team's group place is worth reading, for a team the tournament
 * placed nowhere.
 *
 * Two different absences hide behind a null final place. A tournament still
 * being played has placed nobody yet, and there the best group place is simply
 * where the team stands, which is the honest answer and the one its players
 * want on the evening. A SETTLED tournament whose brackets have not been read
 * yet has placed nobody either, champion included, and announcing that team as
 * having topped a group would be the very mistake this column was added to end.
 */
function groupPlaceReadable(row: {
  placementsAt: Date | null;
  settled: boolean;
}): boolean {
  return row.placementsAt !== null || !row.settled;
}

/**
 * How many tournaments an account has entered, without reading any of them.
 *
 * The tab label needs the number on every section of a profile, while the
 * record itself is fetched only once the reader opens the tab: that read joins
 * across the whole archive and most accounts have never entered a tournament,
 * so paying for it to print a number would be the wrong way round. This is an
 * index scan on `account_id` (4-6ms on the heaviest account on EU, 477 entries)
 * and it rides the parallel batch the profile already makes.
 *
 * Counted DISTINCT on the tournament rather than on the roster line: a player
 * who re-registered with a second team in one tournament has entered it once.
 */
/** Prepared per region: see `db/prepared`. The profile's tab label reads it on
 * every render, and almost no account has entered one, so it is a near-empty
 * index probe paid by everybody. */
const tournamentsEntered = perRegion((region) => {
  const rosters = tournamentTeamPlayersByRegion[region];
  return db
    .select({
      count: sql<number>`count(DISTINCT ${rosters.tournamentId})::int`,
    })
    .from(rosters)
    .where(eq(rosters.accountId, sql.placeholder("accountId")))
    .prepare(`tournaments_entered_${region}`);
});

export async function countPlayerTournaments(
  region: Region,
  accountId: number,
): Promise<number> {
  const [row] = await tournamentsEntered(region).execute({ accountId });
  return row?.count ?? 0;
}

/**
 * A player's tournament record: everything they have entered, newest first,
 * with how far their team got.
 *
 * This is the read the whole mirror exists for. Wargaming publishes tournaments
 * from the tournament's side only, never the player's, so there is nowhere else
 * a player can see what they have played.
 */
export async function getPlayerTournaments(
  region: Region,
  nickname: string,
): Promise<PlayerTournamentRecord | null> {
  const players = playersByRegion[region];
  const [player] = await db
    .select({
      accountId: players.accountId,
      nickname: players.nickname,
      // The crest's own counter, so the tab's summary cannot contradict the
      // mark beside the nickname above it.
      tournamentWins: players.tournamentWins,
    })
    .from(players)
    // Case-insensitive against `lower(nickname)`, which is what the index is on:
    // a plain equality seq-scans the players table (see loadPlayerAchievements).
    .where(sql`LOWER(${players.nickname}) = LOWER(${nickname})`)
    .limit(1);
  if (!player) return null;

  const accountId = Number(player.accountId);
  const rosters = tournamentTeamPlayersByRegion[region];
  const teams = tournamentTeamsByRegion[region];
  const t = tournamentsByRegion[region];

  const rows = await db
    .select({
      tournamentId: t.id,
      title: t.title,
      status: t.status,
      gameModes: t.gameModes,
      tierFrom: t.tierFrom,
      tierTo: t.tierTo,
      minPlayersInTeam: t.minPlayersInTeam,
      maxPlayersInTeam: t.maxPlayersInTeam,
      startAt: t.startAt,
      prize: t.prize,
      // The organiser's own logo and editorial flag, the two things that tell a
      // branded championship from the 51st numbered daily. The catalogue's rows
      // carry both, and a clan's list is read the same way.
      logoUrl: t.logoUrl,
      isFeatured: t.isFeatured,
      teamId: teams.id,
      teamTitle: teams.title,
      teamStatus: teams.status,
      // Where the team finished, written by the winners pass off the same rule
      // the bracket page draws (see tournaments/winners). `placementsAt` is
      // what makes an absent place readable: it says the brackets HAVE been
      // read, so a null place is "knocked out before the decider" rather than
      // "nobody has worked it out yet".
      finalPlace: teams.finalPlace,
      placementsAt: t.placementsAt,
      settled: sql<boolean>`${isArchived(t)}`,
      role: rosters.role,
    })
    .from(rosters)
    .innerJoin(teams, eq(teams.id, rosters.teamId))
    .innerJoin(t, eq(t.id, rosters.tournamentId))
    .where(eq(rosters.accountId, accountId))
    .orderBy(desc(t.startAt));

  const teamIds = rows.map((r) => Number(r.teamId));
  // Group places in one query for every team that needs one, rather than per
  // entry: a regular here has hundreds of entries, and one round trip each
  // would make the tab's cost grow with how much the player competes.
  //
  // Only for the teams the tournament placed nowhere, which is what this is: a
  // consolation reading, the best any one group of any stage put them at. Asked
  // for every team it was the ONLY reading, and a pool won in a 561-pool
  // qualifier published as winning the tournament (see tournaments/winners).
  const needGroup = rows
    .filter((r) => r.finalPlace === null && groupPlaceReadable(r))
    .map((r) => Number(r.teamId));
  const standings = tournamentStandingsByRegion[region];
  const placements = needGroup.length
    ? await db
        .select({
          teamId: standings.teamId,
          best: sql<number | null>`min(${standings.position})`,
        })
        .from(standings)
        .where(inArray(standings.teamId, needGroup))
        .groupBy(standings.teamId)
    : [];
  const groupByTeam = new Map(
    placements.map((p) => [Number(p.teamId), p.best === null ? null : Number(p.best)]),
  );

  // The teams are named by a subquery rather than by the `teamIds` array above,
  // which the group-place read a few lines up can afford and this one cannot. A
  // regular here has thousands of entries (the busiest EU account has 4,491),
  // so the array form ships one bind parameter per team and would eventually
  // meet the driver's parameter ceiling; the subquery is also the faster plan,
  // 79ms against the same account. The rosters of those teams ARE the
  // teammates, so the panel is one grouped pass over them.
  const clans = clansByRegion[region];
  const mateRows = teamIds.length
    ? await db
        .select({
          accountId: rosters.accountId,
          // The name carried on the most recent shared roster, used only when
          // the account is one we never tracked. `max()` would have given a name
          // picked alphabetically, which for a player who renamed is simply the
          // wrong one.
          lastKnownNickname: sql<string>`(array_agg(${rosters.nickname}
            ORDER BY ${t.startAt} DESC))[1]`,
          together: sql<number>`count(DISTINCT ${rosters.tournamentId})::int`,
          // Typed as a string, not a Date: an aggregate inside a raw fragment
          // never reaches drizzle's timestamp mapper, so the driver hands back
          // whatever it parsed. Converted below rather than declared as a Date
          // it is not, which would have travelled as far as the endpoint's own
          // schema validation before anything noticed.
          lastAt: sql<string>`max(${t.startAt})`,
          // NULLIF for the same reason as the roster read: an account
          // discovered but not yet fetched carries no name, and the roster's
          // own record of it is what the row falls back to.
          nickname: sql<string | null>`nullif(${players.nickname}, '')`,
          clanTag: clans.tag,
          clanColor: clans.color,
          // Denormalised on the player row, so the winner's crest costs this
          // query nothing. The three that depend on auth (verified, supporter,
          // streamer) are attached at the API boundary instead, like every
          // other list on the site.
          tournamentWins: players.tournamentWins,
          tournamentFeaturedWins: players.tournamentFeaturedWins,
          tournamentBestTitle: players.tournamentBestTitle,
        })
        .from(rosters)
        .innerJoin(t, eq(t.id, rosters.tournamentId))
        .leftJoin(players, eq(players.accountId, rosters.accountId))
        .leftJoin(clans, eq(clans.id, players.clanId))
        .where(
          and(
            sql`${rosters.teamId} IN (SELECT ${rosters.teamId} FROM ${rosters}
              WHERE ${rosters.accountId} = ${accountId})`,
            sql`${rosters.accountId} <> ${accountId}`,
          ),
        )
        .groupBy(
          rosters.accountId,
          players.nickname,
          clans.tag,
          clans.color,
          players.tournamentWins,
          players.tournamentFeaturedWins,
          players.tournamentBestTitle,
        )
        .orderBy(
          desc(sql`count(DISTINCT ${rosters.tournamentId})`),
          desc(sql`max(${t.startAt})`),
        )
        .limit(TEAMMATE_LIMIT)
    : [];

  const teammates: PlayerTournamentTeammate[] = mateRows.map((m) => ({
    accountId: Number(m.accountId),
    nickname: m.nickname ?? m.lastKnownNickname,
    clanTag: m.clanTag,
    clanColor: m.clanColor,
    tournamentWins: m.tournamentWins ?? 0,
    tournamentFeaturedWins: m.tournamentFeaturedWins ?? 0,
    tournamentBestTitle: m.tournamentBestTitle ?? null,
    together: Number(m.together),
    lastAt: new Date(m.lastAt),
  }));

  const entries = rows.map((r) => ({
    tournamentId: Number(r.tournamentId),
    title: r.title,
    status: r.status as TournamentStatus,
    gameModes: (r.gameModes ?? []) as TournamentGameMode[],
    tierFrom: r.tierFrom,
    tierTo: r.tierTo,
    minPlayersInTeam: r.minPlayersInTeam,
    maxPlayersInTeam: r.maxPlayersInTeam,
    startAt: r.startAt,
    prize: r.prize,
    logoUrl: r.logoUrl,
    isFeatured: r.isFeatured,
    teamId: Number(r.teamId),
    teamTitle: r.teamTitle,
    teamStatus: r.teamStatus as TournamentTeamStatus,
    isCaptain: r.role === "owner",
    finalPlace: r.finalPlace,
    groupPlace: r.finalPlace === null ? groupByTeam.get(Number(r.teamId)) ?? null : null,
  }));

  return {
    accountId,
    nickname: player.nickname,
    entries,
    // The denormalised counter, which is the crest's own number. It agrees with
    // `finalPlace === 1` on the entries beside it, both being written by the
    // winners pass off one rule, and it is still read from the player row: the
    // crest counts a player's whole record, and this strip sits on the same
    // screen as the crest.
    wins: player.tournamentWins,
    teammates,
  };
}


/**
 * One roster line with the account behind it: who they are now, and how they
 * play.
 *
 * `nickname` is what the roster recorded at the time; `currentNickname` is what
 * the account is called today. They differ for anyone who renamed since, and
 * showing both is the honest way to keep an old bracket readable while still
 * linking somewhere that resolves.
 *
 * The stats are null for an account we have never sampled. That is a real state
 * (a tournament roster can name an account the coverage has not reached), not a
 * zero, and the table renders it as absent rather than as a player with no
 * battles.
 */
export type TournamentRosterEntry = {
  accountId: number;
  nickname: string;
  role: string;
  currentNickname: string | null;
  clanTag: string | null;
  clanColor: string | null;
  /** The clan they were in ON THE DAY, which is what the recorded nickname
   * belongs beside. Null when they were in none, or when we cannot resolve it. */
  recordedClanTag: string | null;
  recordedClanColor: string | null;
  battles: number | null;
  winrate: number | null;
  wn8: number | null;
  wnx: number | null;
};

export type TournamentTeamRoster = {
  id: number;
  tournamentId: number;
  title: string;
  status: TournamentTeamStatus;
  ownerAccountId: number | null;
  players: TournamentRosterEntry[];
};

/**
 * One team's roster, joined onto the accounts behind it.
 *
 * Its own read rather than a field on the tournament detail: a championship
 * carries fifty teams of fifteen, and joining stats for all of them would make
 * every bracket page pay for a table only one of them ever shows.
 *
 * Read from `players` and not from the materialized `player_ratings`: that one
 * is the leaderboard's own slice and holds only accounts that qualify for it
 * (eight of one eighteen-player roster, measured), so it would leave most of a
 * team blank.
 */
export async function getTeamRoster(
  region: Region,
  tournamentId: number,
  teamId: number,
): Promise<TournamentTeamRoster | null> {
  const teams = tournamentTeamsByRegion[region];
  const rosters = tournamentTeamPlayersByRegion[region];
  const players = playersByRegion[region];
  const clans = clansByRegion[region];

  const tournaments = tournamentsByRegion[region];
  const [[team], [tournament]] = await Promise.all([
    db
      .select()
      .from(teams)
      .where(and(eq(teams.id, teamId), eq(teams.tournamentId, tournamentId)))
      .limit(1),
    db
      .select({ startAt: tournaments.startAt })
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId))
      .limit(1),
  ]);
  if (!team || !tournament) return null;

  const rows = await db
    .select({
      accountId: rosters.accountId,
      nickname: rosters.nickname,
      role: rosters.role,
      // NULLIF, because a discovered account is a row with no name yet: the
      // snapshot pipeline writes it on its first fetch, and until then an
      // empty string here would render as a blank player linking to nothing.
      // The recorded name is the right answer in that window.
      currentNickname: sql<string | null>`nullif(${players.nickname}, '')`,
      battles: players.battles,
      winrate: players.winrate,
      wn8: players.wn8,
      wnx: players.wnx,
      clanTag: clans.tag,
      clanColor: clans.color,
    })
    .from(rosters)
    .leftJoin(players, eq(players.accountId, rosters.accountId))
    .leftJoin(clans, eq(clans.id, players.clanId))
    .where(eq(rosters.teamId, teamId));

  // The clan each of them was in on the day, so the recorded nickname is shown
  // beside the tag it was carried under rather than beside today's.
  const thenClans = await resolveAccountClans(
    region,
    rows.map((r) => Number(r.accountId)),
    tournament.startAt,
  );

  return {
    id: Number(team.id),
    tournamentId: Number(team.tournamentId),
    title: team.title,
    status: team.status as TournamentTeamStatus,
    ownerAccountId:
      team.ownerAccountId === null ? null : Number(team.ownerAccountId),
    players: rows.map((r) => ({
      accountId: Number(r.accountId),
      nickname: r.nickname,
      role: r.role,
      currentNickname: r.currentNickname,
      clanTag: r.clanTag,
      clanColor: r.clanColor,
      recordedClanTag: thenClans.get(Number(r.accountId))?.tag ?? null,
      recordedClanColor: thenClans.get(Number(r.accountId))?.color ?? null,
      battles: r.battles,
      winrate: r.winrate,
      wn8: r.wn8,
      wnx: r.wnx,
    })),
  };
}

/** One tournament a clan entered, with how its team finished. */
export type ClanTournamentEntry = {
  tournamentId: number;
  title: string;
  status: TournamentStatus;
  gameModes: TournamentGameMode[];
  tierFrom: number | null;
  tierTo: number | null;
  minPlayersInTeam: number;
  maxPlayersInTeam: number;
  startAt: Date;
  prize: string | null;
  /** The organiser's logo, and Wargaming's own editorial flag. Both identify a
   * tournament at a glance, which is what a list of a hundred entries needs. */
  logoUrl: string | null;
  isFeatured: boolean;
  teamId: number;
  teamTitle: string;
  teamStatus: TournamentTeamStatus;
  /** How many of the roster were in the clan on the day, so a reader can judge
   * how much of this was really the clan. */
  clanMembers: number | null;
  /** Where the team finished in the tournament, by the rule the bracket page
   * draws, or null when the tournament placed nothing on it. */
  finalPlace: number | null;
  /** The best place reached in any one group, for a team the tournament never
   * placed. Null when there IS a final place, and when the brackets have not
   * been read yet. */
  groupPlace: number | null;
};

/**
 * One of the clan's own members, and what they have done in tournaments.
 *
 * Answers the question a captain actually has, which is who to field: the clan
 * page already lists who is IN the clan, and this says which of them turns up
 * to compete and which of them wins.
 *
 * Both counters are carried rather than a single score, because the ratio
 * between them is the whole signal and a total hides it. KAIZN's most decorated
 * member has 13 wins from 1,359 entries, the next has 6 from 87: the second
 * wins seven times as often and would be invisible behind a leaderboard sorted
 * on wins alone.
 *
 * The record is the player's WHOLE record, not what they won wearing this tag.
 * A captain picking a line-up is judging the player, and a title won in a
 * previous clan says as much about them as one won here.
 */
export type ClanTournamentPlayer = {
  accountId: number;
  nickname: string;
  /** Tournaments they were on a roster for. */
  entered: number;
  /** The crest's own counter, so a member's row cannot contradict the mark
   * beside their name. */
  wins: number;
  featuredWins: number;
  lastAt: Date;
};

export type ClanTournamentRecord = {
  clanId: number;
  tag: string;
  entries: ClanTournamentEntry[];
  /** Entries whose team finished first in one of the tournament's brackets. */
  wins: number;
  /** The clan's own members who compete, most decorated first. */
  players: ClanTournamentPlayer[];
};

/** How many members the line-up panel shows. */
const CLAN_PLAYER_LIMIT = 24;

/**
 * How many tournaments a clan has entered, without reading any of them. The
 * counterpart of {@link countPlayerTournaments}, and cheap for the same reason
 * the clan record is: the attribution is denormalised onto the team row, so
 * this is an index scan on `clan_id` (1-2ms for the 909 entries of the busiest
 * clan on EU) rather than a walk over every roster in the archive.
 */
export async function countClanTournaments(
  region: Region,
  clanId: number,
): Promise<number> {
  const teams = tournamentTeamsByRegion[region];
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(teams)
    .where(eq(teams.clanId, clanId));
  return row?.count ?? 0;
}

/**
 * Every tournament a clan has entered, newest first.
 *
 * The join that makes this possible does not exist upstream: Wargaming's
 * tournament system knows teams and account ids, never clans. A team is tied to
 * a clan here by matching its roster against clan membership on the day it was
 * played (see `tournaments/clans`), stored on the team row, which is what turns
 * "which tournaments did we play" into an indexed read instead of a walk over
 * every roster in the archive.
 */
export async function getClanTournaments(
  region: Region,
  tag: string,
): Promise<ClanTournamentRecord | null> {
  // Resolved through the shared address lookup rather than by tag here: an
  // ended clan's page is addressed `TAG-<id>`, which matches no tag at all, and
  // its bare tag may belong to a different clan entirely.
  const clanId = await getClanIdByAddress(region, tag);
  if (clanId === null) return null;

  const clans = clansByRegion[region];
  const [clan] = await db
    .select({ tag: clans.tag, tournamentWins: clans.tournamentWins })
    .from(clans)
    .where(eq(clans.id, clanId))
    .limit(1);
  if (!clan) return null;

  const t = tournamentsByRegion[region];
  // Started here rather than after the entries read, because it needs nothing
  // but `clanId`: the two run together and the tab pays the slower of them
  // instead of their sum.
  const members = clanMembersByRegion[region];
  const players = playersByRegion[region];
  const rosters = tournamentTeamPlayersByRegion[region];
  const playerRowsPromise = db
    .select({
      accountId: players.accountId,
      nickname: players.nickname,
      wins: players.tournamentWins,
      featuredWins: players.tournamentFeaturedWins,
      entered: sql<number>`count(DISTINCT ${rosters.tournamentId})::int`,
      lastAt: sql<string>`max(${t.startAt})`,
    })
    .from(members)
    .innerJoin(players, eq(players.accountId, members.accountId))
    .innerJoin(rosters, eq(rosters.accountId, members.accountId))
    .innerJoin(t, eq(t.id, rosters.tournamentId))
    .where(eq(members.clanId, clanId))
    .groupBy(
      players.accountId,
      players.nickname,
      players.tournamentWins,
      players.tournamentFeaturedWins,
    )
    .orderBy(
      desc(players.tournamentWins),
      desc(sql`count(DISTINCT ${rosters.tournamentId})`),
    )
    .limit(CLAN_PLAYER_LIMIT);

  const teams = tournamentTeamsByRegion[region];

  const rows = await db
    .select({
      tournamentId: t.id,
      title: t.title,
      status: t.status,
      gameModes: t.gameModes,
      tierFrom: t.tierFrom,
      tierTo: t.tierTo,
      minPlayersInTeam: t.minPlayersInTeam,
      maxPlayersInTeam: t.maxPlayersInTeam,
      startAt: t.startAt,
      prize: t.prize,
      // The organiser's own logo and editorial flag, the two things that tell a
      // branded championship from the 51st numbered daily. The catalogue's rows
      // carry both, and a clan's list is read the same way.
      logoUrl: t.logoUrl,
      isFeatured: t.isFeatured,
      teamId: teams.id,
      teamTitle: teams.title,
      teamStatus: teams.status,
      clanMembers: teams.clanMembers,
      finalPlace: teams.finalPlace,
      placementsAt: t.placementsAt,
      settled: sql<boolean>`${isArchived(t)}`,
    })
    .from(teams)
    .innerJoin(t, eq(t.id, teams.tournamentId))
    .where(eq(teams.clanId, clanId))
    .orderBy(desc(t.startAt));

  // Group places for every team that needs one, like the player record: a clan
  // that competes weekly has hundreds of entries, and one round trip each would
  // make the tab cost grow with how much the clan plays. Only the teams the
  // tournament placed nowhere, for the reason spelled out there.
  const needGroup = rows
    .filter((r) => r.finalPlace === null && groupPlaceReadable(r))
    .map((r) => Number(r.teamId));
  const standings = tournamentStandingsByRegion[region];
  const placements = needGroup.length
    ? await db
        .select({
          teamId: standings.teamId,
          best: sql<number | null>`min(${standings.position})`,
        })
        .from(standings)
        .where(inArray(standings.teamId, needGroup))
        .groupBy(standings.teamId)
    : [];
  const groupByTeam = new Map(
    placements.map((p) => [Number(p.teamId), p.best === null ? null : Number(p.best)]),
  );

  const entries = rows.map((r) => ({
    tournamentId: Number(r.tournamentId),
    title: r.title,
    status: r.status as TournamentStatus,
    gameModes: (r.gameModes ?? []) as TournamentGameMode[],
    tierFrom: r.tierFrom,
    tierTo: r.tierTo,
    minPlayersInTeam: r.minPlayersInTeam,
    maxPlayersInTeam: r.maxPlayersInTeam,
    startAt: r.startAt,
    prize: r.prize,
    logoUrl: r.logoUrl,
    isFeatured: r.isFeatured,
    teamId: Number(r.teamId),
    teamTitle: r.teamTitle,
    teamStatus: r.teamStatus as TournamentTeamStatus,
    clanMembers: r.clanMembers,
    finalPlace: r.finalPlace,
    groupPlace: r.finalPlace === null ? groupByTeam.get(Number(r.teamId)) ?? null : null,
  }));

  // The clan's current roster crossed with the tournament rosters. Members who
  // have never entered are dropped, but everyone who has is kept, titled or
  // not: three hundred entries without a win is not an empty row, it is a
  // regular competitor, and knowing who in the clan actually turns up is half
  // of what picking a line-up needs. What their row LEADS with changes instead
  // (see the panel): a winner is announced by their titles, everyone else by
  // how much they play.
  //
  // Winners first all the same, then the most active. Wins is a coarse measure
  // of the first group and that is a known trade rather than a hidden one: the
  // same members hold real podiums (one has 2 wins and 51 top-three finishes
  // from 504 entries), but counting those means joining the standings, at 1.97s
  // against 0.47s for this. The fix when it is wanted is a denormalised podium
  // counter beside `tournament_wins`, which the winners pass already walks the
  // standings to write.

  return {
    clanId,
    tag: clan.tag,
    entries,
    // Same as the player twin above: the counter the crest is written from,
    // not a count of best-in-any-group.
    wins: clan.tournamentWins,
    players: (await playerRowsPromise).map((r) => ({
      accountId: Number(r.accountId),
      nickname: r.nickname,
      entered: Number(r.entered),
      wins: r.wins ?? 0,
      featuredWins: r.featuredWins ?? 0,
      lastAt: new Date(r.lastAt),
    })),
  };
}
