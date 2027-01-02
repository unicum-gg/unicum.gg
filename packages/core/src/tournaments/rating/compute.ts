import type { TournamentClanLineupEntry } from "@unicum.gg/shared/db/schema/tournament-ratings";
import {
  COMPETITIVE_ACTIVE_DAYS,
  COMPETITIVE_CLAN_LINEUP,
  COMPETITIVE_MIN_MATCHES,
  decaySkill,
  displayRating,
  newSkill,
  rateMatch,
  recordMatch,
  skillOrdinal,
  type PlayerSkill,
} from "@unicum.gg/shared/wot/competitive-rating";
import type { RatingHistory } from "./history-rows";

const DAY_MS = 86_400_000;

/** A ranked player, as the board stores them. */
export type RankedPlayer = {
  rank: number;
  accountId: number;
  nickname: string;
  clanId: number | null;
  rating: number;
  peak: number;
  matches: number;
  wins: number;
  lastMatchAt: Date;
  lastTournamentId: number;
  lastTeamTitle: string;
};

export type RankedClan = {
  rank: number;
  clanId: number;
  rating: number;
  players: number;
  lineup: TournamentClanLineupEntry[];
};

/**
 * The model's estimate of one tracked account as it stood after its last match,
 * which is what a forecast decays to its own instant.
 */
export type TrackedSkill = {
  accountId: number;
  mu: number;
  s2: number;
  matches: number;
  lastMatchAt: Date;
};

/**
 * A look inside the replay. `beforeTournament` runs once per tournament, just
 * before its first match is rated, with the model as it stood then: exactly
 * what a reader of the tournament's page saw before play, which is what the
 * forecast record scores. The skills are the live ones, so a hook reads them
 * synchronously and never keeps or mutates them.
 */
export type RatingHooks = {
  beforeTournament?: (
    tournamentId: number,
    at: number,
    skills: ReadonlyMap<number, Readonly<PlayerSkill>>,
  ) => void;
};

type Tracked = PlayerSkill & {
  nickname: string;
  lastTeam: number;
  clans: Map<number, number>;
};

/**
 * Replay the whole history through the model and rank who it holds.
 *
 * `now` is when the board is read: every rating is decayed to it before
 * ranking, so a player who stopped six months ago has drifted down by the time
 * they leave the board rather than sitting at their last figure until the cut.
 * The conservative ordinal is what ranks, so a rating is pulled down by the
 * uncertainty it carries and a player cannot climb on a short lucky run.
 */
export function computeRatings(
  history: RatingHistory,
  now: number,
  hooks: RatingHooks = {},
): { players: RankedPlayer[]; clans: RankedClan[]; skills: TrackedSkill[] } {
  const skills = new Map<number, Tracked>();
  const skillOf = (accountId: number, nickname: string, at: number): Tracked => {
    let s = skills.get(accountId);
    if (!s) {
      s = { ...newSkill(at), nickname, lastTeam: 0, clans: new Map() };
      skills.set(accountId, s);
    }
    decaySkill(s, at);
    return s;
  };
  // A roster can list an account twice (a re-registration the system kept), and
  // the same account on both sides of a match is a data error worth skipping
  // rather than rating against itself.
  const roster = (teamId: number, at: number): Tracked[] => {
    const team = history.teams.get(teamId)!;
    const seen = new Set<number>();
    const out: Tracked[] = [];
    for (const p of team.players) {
      if (seen.has(p.accountId)) continue;
      seen.add(p.accountId);
      const s = skillOf(p.accountId, p.nickname, at);
      // The history is chronological, so this leaves the newest roster's name,
      // which is what an account we do not otherwise track is shown under.
      s.nickname = p.nickname;
      out.push(s);
    }
    return out;
  };

  const started = new Set<number>();
  for (const m of history.matches) {
    if (hooks.beforeTournament && !started.has(m.tournamentId)) {
      started.add(m.tournamentId);
      hooks.beforeTournament(m.tournamentId, m.at, skills);
    }
    const first = roster(m.team1, m.at);
    const second = roster(m.team2, m.at);
    if (first.some((s) => second.includes(s))) continue;
    const firstWon = m.winner === m.team1;
    rateMatch(first, second, firstWon);
    for (const [players, teamId, won] of [
      [first, m.team1, firstWon],
      [second, m.team2, !firstWon],
    ] as const) {
      const team = history.teams.get(teamId)!;
      for (const s of players) {
        recordMatch(s, won, m.at);
        s.lastTeam = teamId;
        if (team.clanId != null) s.clans.set(team.clanId, (s.clans.get(team.clanId) ?? 0) + 1);
      }
    }
  }

  // Taken BEFORE the ranking below decays the active players to `now`: a reader
  // decays from `lastMatchAt` itself, and a value already decayed would be
  // widened twice.
  const tracked: TrackedSkill[] = [...skills.entries()]
    .filter(([, s]) => s.matches > 0)
    .map(([accountId, s]) => ({
      accountId,
      mu: s.mu,
      s2: s.s2,
      matches: s.matches,
      lastMatchAt: new Date(s.lastAt),
    }));

  const cutoff = now - COMPETITIVE_ACTIVE_DAYS * DAY_MS;
  const active = [...skills.entries()]
    .filter(([, s]) => s.matches >= COMPETITIVE_MIN_MATCHES && s.lastAt >= cutoff)
    .map(([accountId, s]) => {
      decaySkill(s, now);
      return { accountId, s, ordinal: skillOrdinal(s) };
    })
    .sort((a, b) => b.ordinal - a.ordinal || a.accountId - b.accountId);

  const players: RankedPlayer[] = active.map(({ accountId, s, ordinal }, i) => {
    const team = history.teams.get(s.lastTeam)!;
    return {
      rank: i + 1,
      accountId,
      nickname: s.nickname,
      clanId: mainClan(s.clans),
      rating: displayRating(ordinal),
      // The peak is the best figure the player ever held, so it can never read
      // below the one they hold now.
      peak: Math.max(displayRating(s.peak), displayRating(ordinal)),
      matches: s.matches,
      wins: s.wins,
      lastMatchAt: new Date(s.lastAt),
      lastTournamentId: team.tournamentId,
      lastTeamTitle: team.title,
    };
  });

  return { players, clans: rankClans(players), skills: tracked };
}

/** The clan a player entered the most matches under; the lower id on a tie. */
function mainClan(clans: Map<number, number>): number | null {
  let best: number | null = null;
  let count = 0;
  for (const [clanId, n] of clans) {
    if (n > count || (n === count && best != null && clanId < best)) {
      best = clanId;
      count = n;
    }
  }
  return best;
}

/**
 * A clan is the mean of its best `COMPETITIVE_CLAN_LINEUP` ranked players, so
 * it needs at least that many: a team takes seven to the field, and a clan with
 * two stars and nobody else is not a team.
 */
function rankClans(players: RankedPlayer[]): RankedClan[] {
  const byClan = new Map<number, RankedPlayer[]>();
  for (const p of players) {
    if (p.clanId == null) continue;
    const list = byClan.get(p.clanId);
    if (list) list.push(p);
    else byClan.set(p.clanId, [p]);
  }
  return [...byClan.entries()]
    .filter(([, list]) => list.length >= COMPETITIVE_CLAN_LINEUP)
    .map(([clanId, list]) => {
      // Already in board order, so the first seven are the best seven.
      const lineup = list.slice(0, COMPETITIVE_CLAN_LINEUP);
      const rating = Math.round(lineup.reduce((sum, p) => sum + p.rating, 0) / lineup.length);
      return {
        clanId,
        rating,
        players: list.length,
        lineup: lineup.map((p) => ({
          accountId: p.accountId,
          nickname: p.nickname,
          rating: p.rating,
          rank: p.rank,
        })),
      };
    })
    .sort((a, b) => b.rating - a.rating || a.clanId - b.clanId)
    .map((c, i) => ({ rank: i + 1, ...c }));
}

/**
 * A roster keeps the name an account carried when it was read, which is right
 * for a bracket and wrong for a board: a player who renamed would be listed
 * under a name their profile no longer answers to. So the board takes the
 * current name wherever we track the account, and the clan lineups, built from
 * the player rows, take it too. In place.
 */
export function applyCurrentNicknames(
  players: RankedPlayer[],
  clans: RankedClan[],
  current: ReadonlyMap<number, string>,
): void {
  for (const p of players) p.nickname = current.get(p.accountId) ?? p.nickname;
  const names = new Map(players.map((p) => [p.accountId, p.nickname]));
  for (const c of clans) {
    for (const entry of c.lineup) entry.nickname = names.get(entry.accountId) ?? entry.nickname;
  }
}
