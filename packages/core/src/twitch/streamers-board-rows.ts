/**
 * The streamers board's rows as the API hands them over, from what Postgres
 * answered: pure, so the conversion is tested without a database.
 */

export type StreamersBoardRow = {
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  battles_30d: number | null;
  last_battle_at: Date | null;
  twitch_login: string;
  /** True when the streamer proved the link through Twitch OAuth, false for a
   * curated one. */
  twitch_verified: boolean;
  /** Null until the daily cron has read the channel once. */
  followers: number | null;
};

export type RawStreamersBoardRow = {
  account_id: number | string;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number | string | null;
  wn7: number | string | null;
  wn8: number | string | null;
  wnx: number | string | null;
  pr: number | string | null;
  wtr: number | string | null;
  wn7_30d: number | string | null;
  wn8_30d: number | string | null;
  wnx_30d: number | string | null;
  battles_30d: number | string | null;
  last_battle_at: Date | string | null;
  twitch_login: string;
  twitch_verified: boolean;
  followers: number | string | null;
};

function numberOrNull(value: number | string | null): number | null {
  return value == null ? null : Number(value);
}

export function toStreamersBoardRow(r: RawStreamersBoardRow): StreamersBoardRow {
  return {
    account_id: Number(r.account_id),
    nickname: r.nickname,
    clan_tag: r.clan_tag,
    clan_color: r.clan_color,
    battles: Number(r.battles ?? 0),
    wn7: numberOrNull(r.wn7),
    wn8: numberOrNull(r.wn8),
    wnx: numberOrNull(r.wnx),
    pr: numberOrNull(r.pr),
    wtr: numberOrNull(r.wtr),
    wn7_30d: numberOrNull(r.wn7_30d),
    wn8_30d: numberOrNull(r.wn8_30d),
    wnx_30d: numberOrNull(r.wnx_30d),
    battles_30d: numberOrNull(r.battles_30d),
    last_battle_at: r.last_battle_at ? new Date(r.last_battle_at) : null,
    twitch_login: r.twitch_login,
    twitch_verified: r.twitch_verified,
    followers: numberOrNull(r.followers),
  };
}
