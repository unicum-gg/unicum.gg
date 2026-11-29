import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import {
  onslaughtAggregates,
  onslaughtRatingsByRegion,
  onslaughtSeasonsByRegion,
  playerNameHistoryByRegion,
  playersByRegion,
  type OnslaughtAggregates,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { getPlayerClansBatch } from "@unicum.gg/core/wargaming/wot/clans/listings";
import { type Region } from "@unicum.gg/wargaming";
import { wg } from "../../client";
import {
  getOnslaughtDropouts,
  getOnslaughtEntryCohort,
  getOnslaughtRates,
  type OnslaughtDropout,
} from "./onslaught-fold-read";
import {
  getPreviousOnslaughtSeason,
  type OnslaughtPreviousSeason,
} from "./onslaught-previous";
import { resolveLiveSeason } from "./onslaught-season";
import {
  describeOnslaughtSeason,
  pickOnslaughtSeason,
  type OnslaughtSeason,
  type OnslaughtSeasonRef,
} from "./onslaught-seasons";

export {
  mirrorCommitAt,
  type OnslaughtSeason,
  type OnslaughtSeasonRef,
} from "./onslaught-seasons";

// One standings row. `account_id` is the only stable key: players rename and
// change clans, so the nickname/clan the source recorded at ranking time go
// stale. We therefore resolve the CURRENT nickname/clan by account_id and surface
// both, so the UI links to who the player is now and can note "(as <recorded>)".
export type OnslaughtRow = {
  rank: number;
  account_id: number;
  // Current identity, resolved by account_id (falls back to the recorded values
  // when Wargaming can't resolve the account, e.g. it was deleted).
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  // The identity as it stood on the leaderboard when the season was recorded.
  recordedNickname: string;
  recordedClanTag: string | null;
  recordedClanColor: string | null;
  rating: number;
  battles: number;
  // How hard they have been going at the season, folded from the captures
  // (`onslaught-daily`). Absent for a season we hold no captures of, which is
  // every season that ended before the feeder existed, and for a player who has
  // not moved since they entered the board.
  activeDays?: number;
  battlesPerDay?: number;
  pointsPerDay?: number;
  pointsPerBattle?: number;
  /** Unix seconds of the last capture that moved. */
  lastActiveAt?: number;
  // Battles played in the mode by the time they first appeared on the board:
  // what qualifying cost them. Absent for a season we hold no captures of, and
  // for the handful already ranked when the capture began (see
  // `getAccountsRankedAtFirstCapture`), whose first row is a state, not an entry.
  entryBattles?: number;
  // The account's own rating, every metric, so the reader's chosen one is
  // served rather than one being picked for them. Null for an account we do not
  // track yet, or that has none.
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
};

/**
 * The Onslaught (Competitive 7) leaderboard for a region: one season's standings
 * in rank order, that season's metadata, and the list of all seasons (newest
 * first) for the selector. `eventId` picks a specific season; omitted, it is the
 * current (most recently started) one. A pure read of the `*_onslaught_*` tables
 * the private feeder populates (this codebase never touches the in-game source),
 * so it is a couple of cheap indexed queries. Finished seasons stay in the table
 * under their own `event_id` with a frozen codename/rank-art ordinal.
 */
/**
 * The Onslaught board, a page of it at a time.
 *
 * `limit` and `offset` govern BOTH lists, which is what makes them one rule
 * rather than two: a caller asking for a hundred rows gets the first hundred
 * standings and the first hundred lost places, and the default (the whole
 * board, nothing skipped) is what every existing caller already asked for, so
 * nothing published before this changes its answer.
 *
 * The standings are READ whole whatever the slice, because `aggregates` is the
 * whole board's answer and cannot be computed from a page of it. That costs
 * nothing new: the query was already unbounded in practice, and what the slice
 * saves is the serializing and the crest resolution of thousands of rows the
 * page never draws.
 */
export async function getOnslaughtLeaderboard(
  region: Region,
  limit: number,
  eventId?: string,
  offset = 0,
): Promise<{
  season: OnslaughtSeason | null;
  seasons: OnslaughtSeasonRef[];
  results: OnslaughtRow[];
  /** Everything the page's three aggregate panels read, computed over every
   * ranked row rather than shipped as those rows. */
  aggregates: OnslaughtAggregates;
  /** Players who held a place this season and lost it, newest first. The feeder
   * prunes them from the standings, so they are recovered from the daily fold.
   * Empty for a season we hold no captures of. */
  dropouts: OnslaughtDropout[];
  /** How many of those there are in all, since `dropouts` is a page of them and
   * the board names the count on its own tab. */
  lost: number;
  /** How the season before this one ended, or null when it is the first we
   * hold. The only end state on the page: everything else is mid-flight. */
  previous: OnslaughtPreviousSeason | null;
}> {
  const ratings = onslaughtRatingsByRegion[region];
  const players = playersByRegion[region];

  // All seasons, newest first: the head is the current season (the default), the
  // whole list feeds the selector.
  const picked = await pickOnslaughtSeason(region, eventId);
  if (!picked)
    return {
      season: null,
      seasons: [],
      results: [],
      aggregates: onslaughtAggregates([], {
        elitePosition: null,
        masterPosition: null,
      }),
      dropouts: [],
      lost: 0,
      previous: null,
    };
  const { all: allSeasons, season } = picked;

  const rows = await db
    .select({
      rank: ratings.rank,
      accountId: ratings.accountId,
      recordedName: ratings.name,
      recordedClanTag: ratings.clanTag,
      recordedClanColor: ratings.clanColor,
      currentName: ratings.currentName,
      currentClanTag: ratings.currentClanTag,
      currentClanColor: ratings.currentClanColor,
      rating: ratings.rating,
      battles: ratings.battles,
      // The account's own rating, carried so the board can say what a Legend or
      // a Champion typically is. Every metric, like every other payload that
      // shows one, since the choice is the reader's and is made in the navbar.
      // A nested loop of a few hundred index lookups, ~33ms on EU.
      wn7: players.wn7,
      wn8: players.wn8,
      wnx: players.wnx,
      pr: players.pr,
      wtr: players.wtr,
    })
    .from(ratings)
    .leftJoin(players, eq(players.accountId, ratings.accountId))
    .where(eq(ratings.eventId, season.eventId))
    .orderBy(asc(ratings.rank));



  // The season's own description and the selector rides along with the local
  // reads rather than being awaited before them: the rates the board's own
  // columns show (a grouped scan of the daily fold, a few tens of thousands of
  // rows and about 40ms for a whole season, which is why nothing caches it) and
  // the cohort whose arrival we never saw. Awaited first, their time is added to
  // the description's network round trips instead of hiding inside them. Both
  // come back empty for a season we hold no captures of, and the columns then
  // have nothing to show rather than showing a zero.
  const [described, rates, entryCohort, dropouts, previous] = await Promise.all([
    describeOnslaughtSeason(region, allSeasons, season),
    getOnslaughtRates(region, season.eventId),
    getOnslaughtEntryCohort(region, season.eventId),
    getOnslaughtDropouts(region, season.eventId),
    // How the season before this one ended, which is the only end state we hold
    // and the only thing that can tell a reader whether a running figure is near
    // its final value. One 19ms scan.
    getPreviousOnslaughtSeason(region, {
      startDate: season.startDate,
      yearId: season.yearId,
    }).catch(() => null),
  ]);

  // Every ranked row, which is what the aggregates are read over. Mapped before
  // the slice rather than after it: the figures below describe the board, and a
  // board described from the page a reader happens to be on would say that
  // Legend costs whatever the hundredth-placed player has.
  const allRows: OnslaughtRow[] = rows.map((r) => {
    // A reconciled row uses its materialized current identity (a null current
    // clan means the player genuinely left their clan). An unreconciled row
    // falls back to the recorded snapshot.
    const reconciled = r.currentName != null;
    const accountId = Number(r.accountId);
    const rate = rates.get(accountId);
    // What they had played when they first appeared, which the fold read off
    // their first day. Withheld for the few who were already ranked when the
    // capture began, whose first day is a state rather than an arrival, and
    // for every player of a season whose first capture did not see the whole
    // board, where that distinction cannot be made at all.
    const entryBattles =
      entryCohort.complete && !entryCohort.rankedAtFirstCapture.has(accountId)
        ? rate?.entryBattles
        : undefined;
    return {
      rank: r.rank,
      account_id: accountId,
      nickname: reconciled ? r.currentName! : r.recordedName,
      clan_tag: reconciled ? r.currentClanTag : r.recordedClanTag,
      clan_color: reconciled ? r.currentClanColor : r.recordedClanColor,
      recordedNickname: r.recordedName,
      recordedClanTag: r.recordedClanTag,
      recordedClanColor: r.recordedClanColor,
      rating: r.rating,
      battles: r.battles,
      activeDays: rate?.activeDays,
      battlesPerDay: rate?.battlesPerDay,
      pointsPerDay: rate?.pointsPerDay,
      pointsPerBattle: rate?.pointsPerBattle,
      lastActiveAt: rate?.lastActiveAt,
      entryBattles,
      wn7: r.wn7,
      wn8: r.wn8,
      wnx: r.wnx,
      pr: r.pr,
      wtr: r.wtr,
    };
  });

  return {
    results: allRows.slice(offset, offset + limit),
    aggregates: onslaughtAggregates(allRows, {
      elitePosition: season.elitePosition,
      masterPosition: season.masterPosition,
    }),
    dropouts: dropouts.slice(offset, offset + limit),
    lost: dropouts.length,
    previous,
    season: described.season,
    seasons: described.seasons,
  };
}

// Batched current-nickname lookup by account_id (WG `account/info`, nickname
// only). Returns an empty map on failure so the caller falls back to the
// recorded names.
async function resolveCurrentNames(
  region: Region,
  accountIds: number[],
): Promise<Map<number, string>> {
  if (accountIds.length === 0) return new Map();
  try {
    const byId = await wg
      .region(region)
      .api.wot.accounts.infoBatch({ accountIds, fields: ["nickname"] });
    const out = new Map<number, string>();
    for (const [id, info] of byId) {
      if (info?.nickname) out.set(id, info.nickname);
    }
    return out;
  } catch {
    return new Map();
  }
}

/**
 * Materialize the current identity of the ranked players and seed name-history.
 * The board records each player's nickname/clan at ranking time; players rename
 * and change clans, so this (a) resolves the CURRENT nickname/clan by account_id
 * and writes them onto the standings (`current_*`), so the board serves them as
 * a pure DB read instead of resolving a few thousand accounts against WG on
 * every request; and (b) for each renamed player, inserts the recorded nickname
 * as a former name, so its old URL redirects to the player and their page lists
 * it (the `_players` rename trigger only captures renames observed after we
 * track someone).
 *
 * Fail-soft (an account we can't resolve keeps its prior stored value, never a
 * guess) and idempotent (name-history dedupes against existing rows), so it is
 * safe to re-run and to run per season. Meant to run in the background (it does
 * the expensive WG resolution once per pass), not on the read path.
 */
export async function reconcileOnslaught(
  region: Region,
): Promise<{ resolved: number; formerNames: number }> {
  const ratings = onslaughtRatingsByRegion[region];
  const seasons = onslaughtSeasonsByRegion[region];
  const history = playerNameHistoryByRegion[region];

  // NULLS LAST: a dateless row sorts first under Postgres' DESC default, and
  // this picks the row whose identity gets frozen.
  const allSeasons = await db
    .select()
    .from(seasons)
    .orderBy(sql`${seasons.startDate} DESC NULLS LAST`);
  const season = allSeasons[0];
  if (!season) return { resolved: 0, formerNames: 0 };

  // Freeze the live season's identity. Stamped only when missing, so a past
  // season keeps the name it had while it was live (the localization moves on to
  // the next year once this one archives, and nothing could recover it after).
  //
  // The YEAR is stamped in its own right, and it matters more than it looks:
  // it is unambiguous (the client names the running year outright), and it is
  // what lets the NEXT season count its own position from our archive. A season
  // that goes by without being stamped costs its successor that count.
  if (
    season.codename == null ||
    season.seasonOrdinal == null ||
    season.yearId == null
  ) {
    const taxonomy = await wg
      .region(region)
      .source.comp7.seasonTaxonomy()
      .catch(() => null);
    const live = resolveLiveSeason(taxonomy, allSeasons, season);
    if (taxonomy?.yearId == null) {
      // Loud, because the failure is silent and the deadline is real: the
      // client only names the running year, so a season that goes unstamped
      // until the year rolls over can never be named at all. Reaching here
      // means the year id could not be read from the client sources (the
      // constant moved, or was rewritten in a shape the parser does not match).
      console.warn(
        `[onslaught-reconcile] ${region}: no year id from the client, leaving ${season.eventId} unstamped`,
      );
    }
    if (taxonomy?.yearId != null || live != null) {
      await db
        .update(seasons)
        .set({
          yearId: season.yearId ?? taxonomy?.yearId ?? null,
          yearName: season.yearName ?? taxonomy?.yearName ?? null,
          codename: season.codename ?? live?.name ?? null,
          seasonOrdinal: season.seasonOrdinal ?? live?.ordinal ?? null,
        })
        .where(eq(seasons.eventId, season.eventId));
    }
  }

  const rows = await db
    .select({ accountId: ratings.accountId, name: ratings.name })
    .from(ratings)
    .where(eq(ratings.eventId, season.eventId));
  if (rows.length === 0) return { resolved: 0, formerNames: 0 };

  const accountIds = rows.map((r) => Number(r.accountId));
  const [currentNames, currentClans] = await Promise.all([
    resolveCurrentNames(region, accountIds),
    getPlayerClansBatch(region, accountIds).catch(() => new Map()),
  ]);

  // Materialize the resolved current identity in one bulk UPDATE (unresolved
  // accounts are left untouched, keeping their prior stored value). The payload
  // rides as a single JSON param (`json_to_recordset`) rather than parallel
  // arrays, which drizzle would spread into a row expression.
  const payload = accountIds.flatMap((id) => {
    const nm = currentNames.get(id);
    if (nm == null) return [];
    const clan = currentClans.get(id) ?? null;
    return [
      {
        account_id: id,
        name: nm,
        tag: clan?.tag ?? null,
        color: clan?.color ?? null,
      },
    ];
  });
  if (payload.length > 0) {
    await db.execute(sql`
      UPDATE ${ratings} AS r SET
        current_name = v.name,
        current_clan_tag = v.tag,
        current_clan_color = v.color
      FROM json_to_recordset(${JSON.stringify(payload)}::json)
        AS v(account_id bigint, name text, tag text, color text)
      WHERE r.account_id = v.account_id AND r.event_id = ${season.eventId}
    `);
  }

  // Former-name history: a recorded nickname that differs from the resolved
  // current one is a genuine former name.
  const candidates = rows
    .map((r) => ({ accountId: Number(r.accountId), recorded: r.name }))
    .filter((c) => {
      const current = currentNames.get(c.accountId);
      // Trimmed and case-folded, like the dedupe two lines below and like the
      // roster recovery in `tournaments/names.ts`: WG nicknames are unique
      // case-insensitively, so "PlayerX" resolving as "playerx" is not a former
      // name, and recording it hands the profile a rename nobody can see.
      return (
        current != null &&
        c.recorded.trim() !== "" &&
        current.trim().toLowerCase() !== c.recorded.trim().toLowerCase()
      );
    });
  let formerNames = 0;
  if (candidates.length > 0) {
    const candAccountIds = [...new Set(candidates.map((c) => c.accountId))];
    const existing = await db
      .select({ accountId: history.accountId, nickname: history.nickname })
      .from(history)
      .where(inArray(history.accountId, candAccountIds));
    const seen = new Set(
      existing.map((e) => `${e.accountId}:${e.nickname.toLowerCase()}`),
    );
    const recordedAt = season.endDate ?? season.startDate ?? undefined;
    const toInsert: { accountId: number; nickname: string; recordedAt?: Date }[] =
      [];
    for (const c of candidates) {
      const key = `${c.accountId}:${c.recorded.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      toInsert.push({
        accountId: c.accountId,
        nickname: c.recorded,
        ...(recordedAt ? { recordedAt } : {}),
      });
    }
    if (toInsert.length > 0) await db.insert(history).values(toInsert);
    formerNames = toInsert.length;
  }

  return { resolved: payload.length, formerNames };
}
