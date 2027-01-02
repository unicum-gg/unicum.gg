/**
 * What erasing an account does to each table holding it. The single list the
 * executor (`erase.ts`), the database guard (migration `0186`, whose table list
 * `plan.test.ts` holds to `guardedTables()`) and the schema coverage test read.
 *
 * Three treatments, and which one a table gets follows from whose data the row
 * is:
 *
 * - **The account's own rows are deleted**: its snapshots, marks, ratings, clan
 *   history, garage, board rows, roster entries, and the loadouts of its
 *   battles.
 * - **Another subject's row that names it is scrubbed**: a clan keeps its
 *   leader column and loses the name, a tournament team keeps its place and
 *   loses its owner. A battle keeps the erased player's vehicle, since its
 *   figures are part of every other participant's battle, and loses the
 *   account on it, which the site already draws as it draws a bot.
 * - **What is not ours to change is left, and said so** (`EXEMPT_COLUMNS`).
 *
 * A table added later with an account column fails `plan.test.ts` until it is
 * placed in one of the three, which is the point of keeping this as data.
 */

export enum ErasureAction {
  /** `DELETE ... WHERE account_id = ANY(accounts)`. */
  DeleteByAccount = "delete-by-account",
  /** `DELETE ... WHERE player_id = ANY(player row ids)`: the snapshot family,
   * keyed on `*_players.id` rather than on the account. */
  DeleteByPlayer = "delete-by-player",
  /** Blank `match` and `clear` where `match` names the account (see
   * `BlankValue` for what blank means on that table). */
  ClearColumns = "clear-columns",
  /** The battles table, scrubbed by its own trigger (see `ScrubBattles` in the
   * migration): a no-op update on every battle naming the account fires it. */
  ScrubBattles = "scrub-battles",
}

/** What a cleared column is set to. */
export enum BlankValue {
  /** NULL, where the column allows it. */
  Null = "null",
  /**
   * The table's own "nobody" for NOT NULL columns: 0 for the account id and an
   * empty string for the text beside it. On `clans` that is what Wargaming
   * answers for a clan with no leader and what ~27,000 EU rows already hold,
   * so a cleared leader reads exactly like a disbanded clan's.
   */
  Unset = "unset",
}

export type RegionalTarget =
  | { table: string; action: ErasureAction.DeleteByAccount | ErasureAction.DeleteByPlayer }
  | {
      table: string;
      action: ErasureAction.ClearColumns;
      match: string;
      clear: readonly string[];
      blank: BlankValue;
    }
  | { table: string; action: ErasureAction.ScrubBattles };

const byAccount = (table: string): RegionalTarget => ({
  table,
  action: ErasureAction.DeleteByAccount,
});
const byPlayer = (table: string): RegionalTarget => ({
  table,
  action: ErasureAction.DeleteByPlayer,
});

/**
 * The per-region tables, named without their `<region>_` prefix, in the order
 * they are processed: the snapshot family first since it is found through the
 * player row, the player row itself last.
 */
export const REGIONAL_TARGETS: readonly RegionalTarget[] = [
  byPlayer("player_snapshots"),
  byPlayer("tank_snapshots"),
  byPlayer("tank_modes"),
  byPlayer("player_achievements"),
  byPlayer("player_tank_achievements"),
  byPlayer("player_archived_modes"),
  byPlayer("player_skirmish_tiers"),
  byAccount("player_clan_history"),
  byAccount("player_garage"),
  byAccount("player_languages"),
  byAccount("player_marks"),
  byAccount("player_name_history"),
  byAccount("player_period_ratings"),
  byAccount("player_ratings"),
  byAccount("player_refresh_queue"),
  byAccount("player_tanks"),
  byAccount("player_tier_window_ratings"),
  byAccount("tank_loadouts"),
  byAccount("tank_mark_holders"),
  byAccount("top_marks_by_tank"),
  byAccount("top_players"),
  byAccount("top_players_by_tank"),
  byAccount("clanless_players"),
  // Not in the drizzle schema: created by migration 0164 for the Hall of Fame
  // capture and written by raw SQL.
  byAccount("hof_vehicle_rows"),
  byAccount("maneuvers_players"),
  byAccount("maneuvers_player_history"),
  byAccount("onslaught_daily"),
  byAccount("onslaught_rating_history"),
  byAccount("onslaught_ratings"),
  byAccount("tournament_player_ratings"),
  byAccount("tournament_player_skills"),
  // Removed from the roster rather than renamed: the bracket is the team's and
  // keeps every result, and a roster line with no person behind it says
  // nothing a reader could use.
  byAccount("tournament_team_players"),
  byAccount("clan_members"),
  byAccount("clan_recent_events"),
  byAccount("battle_loadouts"),
  {
    table: "tournament_teams",
    action: ErasureAction.ClearColumns,
    match: "owner_account_id",
    clear: [],
    blank: BlankValue.Null,
  },
  {
    table: "clans",
    action: ErasureAction.ClearColumns,
    match: "leader_id",
    clear: ["leader_name"],
    blank: BlankValue.Unset,
  },
  {
    table: "clans",
    action: ErasureAction.ClearColumns,
    match: "creator_id",
    clear: ["creator_name"],
    blank: BlankValue.Unset,
  },
  { table: "battles", action: ErasureAction.ScrubBattles },
  byAccount("players"),
];

/**
 * The per-region tables the database itself refuses an erased account on.
 *
 * Every table whose rows are the account's own, since that is what a late
 * write would bring back (a clan's event log naming a former member, a
 * tournament re-mirrored, the next roster read). The battles are guarded by
 * their own scrubbing trigger instead, and the cleared columns need nothing:
 * the next write of those rows carries whatever Wargaming now says, which no
 * longer names the account.
 */
export function guardedTables(): string[] {
  return REGIONAL_TARGETS.filter((t) => t.action === ErasureAction.DeleteByAccount).map(
    (t) => t.table,
  );
}

/**
 * Account columns deliberately left alone, each with the reason. Keyed
 * `table.column`, regional tables without their prefix.
 */
export const EXEMPT_COLUMNS: Readonly<Record<string, string>> = {
  "account_erasures.account_id":
    "the record of the erasure itself, and the exclusion list: the id with nothing attached, kept so a request can be shown handled and the account kept out",
  "maneuvers_tokens.account_id":
    "the game session our own Maneuvers feeder spends, which is our account, not a player's",
  "account.account_id":
    "a signed-in account: reported on Discord and handled by hand with the rest of it, since the payment records it carries are kept for accounting",
  "clan_boost_workflow.owner_account_id":
    "a signed-in account's clan automation, handled by hand with the account it belongs to",
  "mark_records.previous_account_id":
    "cleared by the global step, together with the name beside it (see GLOBAL_STEPS)",
};

/**
 * The global tables, each one a statement in `erase.ts`. Listed so the
 * coverage test knows them; their SQL lives with the executor because each
 * has its own way of naming a region.
 */
export const GLOBAL_STEPS: readonly string[] = [
  "battle_replays",
  "battle_comments",
  "tank_ratings",
  "map_ratings",
  "mark_records",
  "streamers",
  "loadout_privacy",
];

/** How a column holding an account is recognised, by name. */
export function isAccountColumn(column: string): boolean {
  return (
    column === "account_id" ||
    column === "player_id" ||
    column.endsWith("_account_id") ||
    column === "leader_id" ||
    column === "creator_id"
  );
}

/** Strips the region prefix a per-region table is created with. */
export function unprefixedTable(name: string, regions: readonly string[]): string {
  for (const region of regions) {
    if (name.startsWith(`${region}_`)) return name.slice(region.length + 1);
  }
  return name;
}
