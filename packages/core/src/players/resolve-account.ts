import { sql } from "drizzle-orm";
import {
  playerSnapshotsByRegion,
  playersByRegion,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { db } from "@unicum.gg/core/db";
import { discoverPlayersBackground } from "@unicum.gg/core/discovery/players";
import { findAccountIdByFormerNickname } from "@unicum.gg/core/players/name-history";
import {
  type PlayerInitialData,
  type PlayerLookup,
  loadPlayerInitialData,
} from "@unicum.gg/core/players/initial-data";
import { findAccountIdByRosterNickname } from "@unicum.gg/core/tournaments/roster-names";
import { findPlayerByNickname } from "@unicum.gg/core/wargaming/wot/accounts";

/**
 * Which account a nickname names, and everything we already hold about it.
 *
 * `nickname` is the name that account goes by as far as this resolution could
 * tell, which the caller compares with the one it was asked for to decide
 * whether to redirect. Null when only an id was recovered, so nothing may claim
 * the account answers to a name.
 */
export type ResolvedAccount = {
  accountId: number;
  initial: PlayerInitialData;
  nickname: string | null;
};

/**
 * Who a nickname belongs to, in four steps, ordered by authority.
 *
 * 1. Our own players table, which is the current holder as of our last refresh.
 * 2. Wargaming, which knows every current name and no past one.
 * 3. Our rename history, a rename we watched happen.
 * 4. The tournament rosters, the only archive we hold of a name dropped before
 *    we were watching: on EU, 462 history rows against 147,800 distinct roster
 *    nicknames nobody carries today.
 *
 * **Wargaming before either archive, or a reclaimed nickname sends its visitors
 * to the player who used to hold it.** Which is also why a FAILED Wargaming
 * lookup stops the resolution here rather than falling through: a blip is
 * indistinguishable from "nobody carries this name", and continuing would hand
 * a live player's URL to whichever account last entered a tournament under it.
 * Harmless while the history held 462 rows, a redirect onto a stranger's
 * profile against 147,800.
 */
export async function resolveAccountByNickname(
  region: Region,
  nickname: string,
): Promise<ResolvedAccount | null> {
  const initial = await loadPlayerInitialData(region, { nickname });
  if (initial.player)
    return {
      accountId: initial.player.accountId,
      initial,
      nickname: initial.player.nickname,
    };

  let wargamingAnswered = true;
  const found = await findPlayerByNickname(region, nickname).catch((err) => {
    wargamingAnswered = false;
    console.warn("[player detail] findPlayerByNickname failed:", err);
    return null;
  });
  if (found)
    return {
      accountId: found.account_id,
      initial: await loadPlayerInitialData(region, {
        accountId: found.account_id,
      }),
      nickname: found.nickname,
    };
  if (!wargamingAnswered) return null;

  const formerOwner = await formerAccountId(region, nickname);
  if (formerOwner === null) return null;
  const byAccount = await loadPlayerInitialData(region, {
    accountId: formerOwner,
  });

  // **A past name is served from what we hold, never fetched for.** The rosters
  // name 117,000 EU accounts we have never tracked, every one of them linked
  // from a team page, and a cold assembly spends two 1 RPS clan-portal calls
  // (the clan history, then the marks) on top of the account fetches. Letting a
  // page view start one per dead link hands a crawl of the tournament archive a
  // budget the clan backfill already owns, and the wait is what took the
  // cluster down on 2026-09-15. So an untracked account is handed to discovery,
  // which is a plain insert, and the snapshot pipeline fetches it on its own
  // schedule and in its own batches. The name resolves on a later visit, and
  // the team page stops linking a dead one at the same time.
  if (byAccount.player && byAccount.latestSnapshot)
    return {
      accountId: formerOwner,
      initial: byAccount,
      nickname: byAccount.player.nickname,
    };
  discoverPlayersBackground(region, [{ accountId: formerOwner }]);
  return null;
}

/** The account that last went by this name, ours first and the rosters after.
 * Both are single indexed reads and the miss is the common case here (a typo, a
 * bot, a scraper all reach this), so they run together rather than in turn. */
async function formerAccountId(
  region: Region,
  nickname: string,
): Promise<number | null> {
  const [renamed, entrant] = await Promise.all([
    findAccountIdByFormerNickname(region, nickname).catch(() => null),
    findAccountIdByRosterNickname(region, nickname).catch(() => null),
  ]);
  return renamed ?? entrant;
}

/** Who a nickname belongs to, and nothing else. */
export type ResolvedAccountId = {
  accountId: number;
  /** Our own row's id, null when only Wargaming knows the account. */
  playerId: number | null;
  /** The name the account goes by, as far as this resolution could tell. Null
   * when only an id was recovered, as in `ResolvedAccount`. */
  nickname: string | null;
};

/**
 * The same four-step resolution as `resolveAccountByNickname`, reading the
 * player row alone instead of their whole history.
 *
 * It exists because most callers want the account id and never look at the
 * payload beside it. `loadPlayerInitialData` reads EVERY tank snapshot the
 * account holds and windows over them four times, which is the right cost for
 * the profile that renders all of it and absurd for a battle list that needs a
 * number: measured over 9.5 days to 2026-12-27 it was the database's single
 * heaviest reader at 7,134,968 calls, 94ms and 103 disk reads each, 185
 * core-hours of 1,831, and over half those calls came from the three `battles`
 * endpoints. This is one probe of `*_players_nickname_prefix_idx`, 0.1ms.
 *
 * It is written out rather than layered under the full resolution, which would
 * answer the same thing in two round trips where it answers in one, on the
 * busiest endpoint we have. The steps and their order are the contract and the
 * reasoning behind them is on `resolveAccountByNickname`: keep the two in step.
 */
export async function resolveAccountIdByNickname(
  region: Region,
  nickname: string,
): Promise<ResolvedAccountId | null> {
  const mine = await readPlayerRow(region, { nickname });
  if (mine)
    return {
      accountId: mine.accountId,
      playerId: mine.id,
      nickname: mine.nickname,
    };

  let wargamingAnswered = true;
  const found = await findPlayerByNickname(region, nickname).catch((err) => {
    wargamingAnswered = false;
    console.warn("[player resolve] findPlayerByNickname failed:", err);
    return null;
  });
  if (found) {
    const row = await readPlayerRow(region, { accountId: found.account_id });
    return {
      accountId: found.account_id,
      playerId: row?.id ?? null,
      nickname: found.nickname,
    };
  }
  if (!wargamingAnswered) return null;

  const formerOwner = await formerAccountId(region, nickname);
  if (formerOwner === null) return null;
  const byAccount = await readPlayerRow(region, { accountId: formerOwner });
  // A past name is served from what we hold and never fetched for, so an
  // account we have no snapshot of is handed to discovery and resolves on a
  // later visit. See `resolveAccountByNickname` for what a fetch would cost.
  if (byAccount?.hasSnapshot)
    return {
      accountId: formerOwner,
      playerId: byAccount.id,
      nickname: byAccount.nickname,
    };
  discoverPlayersBackground(region, [{ accountId: formerOwner }]);
  return null;
}

type PlayerRow = {
  id: number;
  accountId: number;
  nickname: string;
  /** Whether we hold any snapshot of the account, which is what separates an
   * account we can serve a past name for from one we have only discovered. */
  hasSnapshot: boolean;
};

/**
 * One indexed read of the player row, with whether any snapshot stands behind
 * it. Soft-deleted rows are returned, as `loadPlayerInitialData` returns them.
 *
 * Written out as one statement with its own aliases rather than through the
 * query builder, because a drizzle column interpolated into a raw `sql`
 * fragment renders UNQUALIFIED: `${players.id}` inside the `EXISTS` came out as
 * `"id"`, which the subquery resolved against its own table, so it asked
 * whether any snapshot's `player_id` equals its own `id`. Uncorrelated, so it
 * scanned the 35 GB of `*_player_snapshots` until a row matched: 75 to 130
 * SECONDS against 4.7ms, and the wrong question besides.
 */
async function readPlayerRow(
  region: Region,
  lookup: PlayerLookup,
): Promise<PlayerRow | null> {
  const players = playersByRegion[region];
  const snapshots = playerSnapshotsByRegion[region];
  const match =
    "accountId" in lookup
      ? sql`p.account_id = ${lookup.accountId}`
      : sql`LOWER(p.nickname) = LOWER(${lookup.nickname})`;
  const [row] = (await db.execute(sql`
    SELECT p.id, p.account_id, p.nickname,
           EXISTS (
             SELECT 1 FROM ${snapshots} s WHERE s.player_id = p.id
           ) AS has_snapshot
    FROM ${players} p
    WHERE ${match}
    LIMIT 1
  `)) as unknown as Array<{
    id: string | number;
    account_id: string | number;
    nickname: string;
    has_snapshot: boolean;
  }>;
  return row
    ? {
        id: Number(row.id),
        accountId: Number(row.account_id),
        nickname: row.nickname,
        hasSnapshot: row.has_snapshot === true,
      }
    : null;
}
