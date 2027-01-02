import { and, eq, gt, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { db } from "@unicum.gg/core/db";
import { prepared } from "@unicum.gg/core/db/prepared";
import {
  account,
  discordBoosters,
  playersByRegion,
  streamers,
  subscription,
  supportProfile,
  user,
  SUPPORTER_STATUSES,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

/**
 * The public, per-player badge crests carried in leaderboard/list payloads.
 * `verified` = the owner connected this WoT account on the site (Wargaming.net
 * ID sign-in); `supporter` = an active, non-anonymous support subscription (a
 * one-off donation is not one: the badge says the account is funding the site);
 * `streamer` = a linked Twitch channel (a streamer, live or not). The real-time
 * "live" pill is deliberately not here: it changes by the second and
 * self-resolves client-side from the shared streamers stream.
 *
 * The streamer badge carries the Twitch login (so it can link to the channel);
 * a non-null `twitchLogin` means the account is a streamer.
 */
export type PlayerBadges = {
  verified: boolean;
  supporter: boolean;
  twitchLogin: string | null;
  /** Tournaments this account was on the winning roster of, and how many of
   * those were events Wargaming flags as featured. Read off the denormalised
   * player columns, so it costs one indexed lookup for the whole batch rather
   * than a walk through the archive's rosters. */
  tournamentWins: number;
  tournamentFeaturedWins: number;
  tournamentBestTitle: string | null;
  /** The best Onslaught place this account has ever held, and what it took.
   * Null tier means never ranked, which is almost everybody: the board lists
   * only players who reach Champion, a few thousand per region. Read off the
   * same denormalised player row as the tournament honours beside it. */
  onslaughtBestTier: string | null;
  onslaughtBestRank: number | null;
  onslaughtSeasons: number;
};


/** The synthetic login email that bridges a WG account to its Better Auth user
 * (`<accountId>@<region>.wargaming.local`, see auth/wargaming `synthEmail`). */
function synthEmail(region: string, accountId: number): string {
  return `${accountId}@${region}.wargaming.local`;
}

/**
 * Resolve the public badges for a batch of accounts in one region, in three
 * cheap indexed lookups against the auth + streamers tables. Each flag is
 * independent (a streamer needn't be a connected user); accounts with no badge
 * simply get no entry (callers treat a missing entry as all-false).
 */
export async function resolvePlayerBadges(
  region: string,
  accountIds: number[],
): Promise<Map<number, PlayerBadges>> {
  const result = new Map<number, PlayerBadges>();
  const unique = [...new Set(accountIds)];
  if (unique.length === 0) return result;

  const ensure = (id: number): PlayerBadges => {
    let entry = result.get(id);
    if (!entry) {
      entry = {
        verified: false,
        supporter: false,
        twitchLogin: null,
        tournamentWins: 0,
        tournamentFeaturedWins: 0,
        tournamentBestTitle: null,
        onslaughtBestTier: null,
        onslaughtBestRank: null,
        onslaughtSeasons: 0,
      };
      result.set(id, entry);
    }
    return entry;
  };

  const idByEmail = new Map<string, number>();
  for (const id of unique) idByEmail.set(synthEmail(region, id), id);
  const emails = [...idByEmail.keys()];

  const players = playersByRegion[region as Region];
  const [verifiedRows, supporterRows, streamerRows, honourRows] = await Promise.all([
    // Verified: a connected user exists (login is Wargaming-only, so any user
    // for the synthetic email means the account was connected here).
    db.select({ email: user.email }).from(user).where(inArray(user.email, emails)),
    // Supporter: active, non-anonymous subscription for a connected user. The
    // opt-out lives on the support profile (a one-off donor has no subscription
    // to carry it), so a user with no profile row never opted out.
    db
      .select({ email: user.email })
      .from(subscription)
      .innerJoin(user, eq(user.id, subscription.userId))
      .leftJoin(supportProfile, eq(supportProfile.userId, subscription.userId))
      .where(
        and(
          inArray(user.email, emails),
          inArray(subscription.status, [...SUPPORTER_STATUSES]),
          or(
            isNull(supportProfile.anonymous),
            eq(supportProfile.anonymous, false),
          ),
        ),
      ),
    // Streamer: a linked Twitch channel (curated seed or owner-confirmed).
    db
      .select({ accountId: streamers.accountId, twitchLogin: streamers.twitchLogin })
      .from(streamers)
      .where(
        and(eq(streamers.region, region), inArray(streamers.accountId, unique)),
      ),
    // Earned honours, straight off the player row: tournaments and Onslaught in
    // ONE query rather than two, since they live on the same table behind the
    // same batch of ids and a second round trip would be a second connection
    // out of a pool the busiest page already competes for. Only the rows
    // holding at least one honour come back, which on any board is a handful of
    // the batch.
    db
      .select({
        accountId: players.accountId,
        wins: players.tournamentWins,
        featured: players.tournamentFeaturedWins,
        bestTitle: players.tournamentBestTitle,
        onslaughtTier: players.onslaughtBestTier,
        onslaughtRank: players.onslaughtBestRank,
        onslaughtSeasons: players.onslaughtSeasons,
      })
      .from(players)
      .where(
        and(
          inArray(players.accountId, unique),
          or(
            gt(players.tournamentWins, 0),
            isNotNull(players.onslaughtBestTier),
          ),
        ),
      ),
  ]);

  for (const row of verifiedRows) {
    const id = idByEmail.get(row.email);
    if (id !== undefined) ensure(id).verified = true;
  }
  for (const row of supporterRows) {
    const id = idByEmail.get(row.email);
    if (id !== undefined) ensure(id).supporter = true;
  }
  for (const row of streamerRows) ensure(row.accountId).twitchLogin = row.twitchLogin;
  for (const row of honourRows) {
    const entry = ensure(Number(row.accountId));
    entry.tournamentWins = row.wins;
    entry.tournamentFeaturedWins = row.featured;
    entry.tournamentBestTitle = row.bestTitle;
    entry.onslaughtBestTier = row.onslaughtTier;
    entry.onslaughtBestRank = row.onslaughtRank;
    entry.onslaughtSeasons = row.onslaughtSeasons;
  }

  return result;
}

/** Whether a single WoT account has been connected on the site. */
export async function isAccountVerified(
  region: string,
  accountId: number,
): Promise<boolean> {
  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, synthEmail(region, accountId)))
    .limit(1);
  return !!row;
}

/**
 * Whether a single WoT account's owner boosts our Discord server: the account
 * is connected, its user has linked Discord, and that Discord account is in
 * `discord_boosters`. Profile-only, unlike the crests above, which ride every
 * list: it rewards a few people for something they chose to do for the
 * community, and the profile is where they will look for it.
 */
/** Prepared once: every table in this join is global, so there is no region to
 * key on. A three-table join paid on every profile render, for a crest almost
 * nobody carries. */
const boosterFor = prepared(() =>
  db
    .select({ id: discordBoosters.discordUserId })
    .from(user)
    .innerJoin(
      account,
      and(eq(account.userId, user.id), eq(account.providerId, "discord")),
    )
    .innerJoin(
      discordBoosters,
      eq(discordBoosters.discordUserId, account.accountId),
    )
    .where(eq(user.email, sql.placeholder("email")))
    .limit(1)
    .prepare("account_booster"),
);

export async function isAccountBooster(
  region: string,
  accountId: number,
): Promise<boolean> {
  const [row] = await boosterFor().execute({
    email: synthEmail(region, accountId),
  });
  return !!row;
}

/** The Twitch login linked to a single WoT account, or null if not a streamer.
 * Used by the player detail payload to link the streamer crest to the channel. */
/** Prepared once: `streamers` is global and carries the region as a column, so
 * the region is a parameter rather than a key. */
const twitchLoginFor = prepared(() =>
  db
    .select({ twitchLogin: streamers.twitchLogin })
    .from(streamers)
    .where(
      and(
        eq(streamers.region, sql.placeholder("region")),
        eq(streamers.accountId, sql.placeholder("accountId")),
      ),
    )
    .limit(1)
    .prepare("account_twitch_login"),
);

export async function getAccountTwitchLogin(
  region: string,
  accountId: number,
): Promise<string | null> {
  const [row] = await twitchLoginFor().execute({ region, accountId });
  return row?.twitchLogin ?? null;
}
