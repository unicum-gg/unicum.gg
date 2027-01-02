import { sql, type SQL } from "drizzle-orm";
import { BlankValue, ErasureAction, type RegionalTarget } from "./plan";

/**
 * The SQL each step of an erasure runs, built from the plan and nothing else,
 * so what the executor does can be read (and tested) without a database.
 */

/**
 * An id list as a typed array literal.
 *
 * A literal rather than a bound parameter: the driver hands a JS array to
 * postgres as one parameter of unknown element type (see `resolve/index.ts`).
 * Every element is checked to be a safe integer first, so nothing but digits
 * can reach the raw text.
 */
export function idArray(ids: readonly number[], type: "bigint" | "integer"): SQL {
  for (const id of ids) {
    if (!Number.isSafeInteger(id)) throw new Error(`not an id: ${String(id)}`);
  }
  return sql.raw(`'{${ids.join(",")}}'::${type}[]`);
}

/**
 * The `<region>-<account>` ids the signed-in side stores a Wargaming account
 * under (Better Auth's `account.account_id`, `loadout_privacy`), as a literal.
 * The region is held to lowercase letters for the reason `idArray` holds ids
 * to digits.
 */
export function identityArray(region: string, ids: readonly number[]): SQL {
  if (!/^[a-z]+$/.test(region)) throw new Error(`not a region: ${region}`);
  for (const id of ids) {
    if (!Number.isSafeInteger(id)) throw new Error(`not an id: ${String(id)}`);
  }
  return sql.raw(`ARRAY[${ids.map((id) => `'${region}-${id}'`).join(",")}]::text[]`);
}

/** The statement for one per-region table, or null when it has nothing to do. */
export function regionalStatement(
  region: string,
  target: RegionalTarget,
  accountIds: readonly number[],
  playerIds: readonly number[],
): SQL | null {
  const table = sql.identifier(`${region}_${target.table}`);
  const accounts = idArray(accountIds, "bigint");
  switch (target.action) {
    case ErasureAction.DeleteByPlayer:
      if (playerIds.length === 0) return null;
      return sql`DELETE FROM ${table} WHERE player_id = ANY(${idArray(playerIds, "integer")})`;
    case ErasureAction.DeleteByAccount:
      return sql`DELETE FROM ${table} WHERE account_id = ANY(${accounts})`;
    case ErasureAction.ClearColumns: {
      const unset = target.blank === BlankValue.Unset;
      const columns = [
        sql`${sql.identifier(target.match)} = ${unset ? sql.raw("0") : sql.raw("NULL")}`,
        ...target.clear.map((c) => sql`${sql.identifier(c)} = ${sql.raw(unset ? "''" : "NULL")}`),
      ];
      return sql`UPDATE ${table} SET ${sql.join(columns, sql`, `)}
        WHERE ${sql.identifier(target.match)} = ANY(${accounts})`;
    }
    case ErasureAction.ScrubBattles:
      // A no-op assignment: the table's `erasure_scrub_battle` trigger does the
      // scrubbing, so a battle already held and one arriving later are
      // scrubbed by the same code. The three conditions are the three places a
      // battle can name an account; the first is served by the GIN index.
      return sql`UPDATE ${table} SET player_ids = player_ids
        WHERE player_ids && ${accounts}
           OR reported_by && ${accounts}
           OR replay_by = ANY(${accounts})`;
  }
}

/**
 * The global tables, in one list, each naming the account the way it does.
 *
 * Replays are not here: their rows are deleted with `RETURNING key` so the
 * files can follow (`erase.ts`).
 */
export function globalStatements(region: string, accountIds: readonly number[]): SQL[] {
  const accounts = idArray(accountIds, "bigint");
  const identities = identityArray(region, accountIds);
  return [
    // A battle comment is placed by the battle's region and written by the
    // author's, which is the one that names the account.
    sql`DELETE FROM battle_comments WHERE author_region = ${region} AND account_id = ANY(${accounts})`,
    sql`DELETE FROM tank_ratings WHERE region = ${region} AND account_id = ANY(${accounts})`,
    sql`DELETE FROM map_ratings WHERE region = ${region} AND account_id = ANY(${accounts})`,
    sql`DELETE FROM mark_records WHERE region = ${region} AND account_id = ANY(${accounts})`,
    sql`UPDATE mark_records SET previous_account_id = NULL, previous_nickname = NULL
      WHERE region = ${region} AND previous_account_id = ANY(${accounts})`,
    sql`DELETE FROM streamers WHERE region = ${region} AND account_id = ANY(${accounts})`,
    sql`DELETE FROM loadout_privacy WHERE wargaming_account = ANY(${identities})`,
  ];
}

/** The signed-in accounts linked to these Wargaming accounts, by link id. */
export function signedInAccountsQuery(region: string, accountIds: readonly number[]): SQL {
  const identities = identityArray(region, accountIds);
  return sql`SELECT account_id, user_id FROM account
    WHERE provider_id = 'wargaming' AND account_id = ANY(${identities})`;
}

/**
 * Every nickname an erased account's cached profile can sit under: the one the
 * player row carries and each one its name history recorded.
 *
 * The profile payload is cached per nickname AS ASKED, and a former nickname
 * still resolves to the account through its name history, so a page opened
 * under an old name is cached under that name. Busting only the current one
 * left such a page up for the cache's hour after the account was erased. The
 * names are read in the erasure's own player read, since the history rows go
 * with the account, and compared case-folded like the cache key.
 */
export function profileNames(
  held: readonly { nickname: string | null; former: readonly string[] | null }[],
): string[] {
  const seen = new Map<string, string>();
  for (const row of held) {
    for (const raw of [row.nickname ?? "", ...(row.former ?? [])]) {
      const name = raw.trim();
      if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
    }
  }
  return [...seen.values()];
}
