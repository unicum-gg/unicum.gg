import { sql, type SQL } from "drizzle-orm";
import {
  MAX_SPOKEN_LANGUAGES,
  account,
  subscription,
  supportProfile,
  SUPPORTER_STATUSES,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";

/**
 * The languages players chose to add in their settings, as a relation
 * `(account_id bigint, languages text[])` for one region, ready to splice into
 * a `WITH`. Only accounts whose subscription is active, so the option stops
 * counting when the pledge does and comes back with it, and capped at
 * `MAX_SPOKEN_LANGUAGES` here as well as at the write, so lowering the cap
 * takes effect without rewriting what was stored.
 *
 * One definition for both shapes the site needs: the SQL inference behind the
 * language boards splices this in, and `readSpokenLanguages` reads it for the
 * passes that score languages in TypeScript.
 *
 * The account is found through the Wargaming login, whose key is
 * `<region>-<account id>`. A handful of rows: supporters who set one.
 */
export function spokenLanguagesSql(region: Region): SQL {
  // DISTINCT ON the account: one Wargaming account can be bound to more than
  // one login (measured: two on the same EU account), and a duplicate here is
  // a duplicate row on every board that joins it. The latest edit wins.
  return sql`
    SELECT DISTINCT ON (split_part(${account.accountId}, '-', 2)::bigint)
      split_part(${account.accountId}, '-', 2)::bigint AS account_id,
      ${supportProfile.spokenLanguages}[1:${sql.raw(String(MAX_SPOKEN_LANGUAGES))}] AS languages
    FROM ${supportProfile}
    INNER JOIN ${account}
      ON ${account.userId} = ${supportProfile.userId}
      AND ${account.providerId} = 'wargaming'
      AND ${account.accountId} LIKE ${`${region}-%`}
    WHERE cardinality(${supportProfile.spokenLanguages}) > 0
      AND EXISTS (
        SELECT 1 FROM ${subscription}
        WHERE ${subscription.userId} = ${supportProfile.userId}
          AND ${subscription.status} IN (${sql.join(SUPPORTER_STATUSES.map((s) => sql`${s}`), sql`, `)})
      )
    ORDER BY split_part(${account.accountId}, '-', 2)::bigint,
      ${supportProfile.updatedAt} DESC
  `;
}

/** The same, read into a map by account id, for the TypeScript passes. */
export async function readSpokenLanguages(
  region: Region,
  accountIds?: number[],
): Promise<Map<number, string[]>> {
  if (accountIds && accountIds.length === 0) return new Map();
  const rows = (await db.execute(sql`
    SELECT account_id, languages FROM (${spokenLanguagesSql(region)}) s
    ${accountIds ? sql`WHERE account_id IN (${sql.join(accountIds.map((id) => sql`${id}`), sql`, `)})` : sql``}
  `)) as unknown as { account_id: string | number; languages: string[] }[];
  return new Map(rows.map((r) => [Number(r.account_id), r.languages]));
}

/** What the signed-in user stored, whatever their pledge, for the settings. */
export async function getSpokenLanguages(userId: string): Promise<string[]> {
  const rows = (await db.execute(sql`
    SELECT ${supportProfile.spokenLanguages} AS languages
    FROM ${supportProfile}
    WHERE ${supportProfile.userId} = ${userId}
  `)) as unknown as { languages: string[] | null }[];
  return rows[0]?.languages ?? [];
}

/** Store the user's spoken languages (already validated). */
export async function setSpokenLanguages(
  userId: string,
  languages: string[],
): Promise<void> {
  await db
    .insert(supportProfile)
    .values({ userId, spokenLanguages: languages })
    .onConflictDoUpdate({
      target: supportProfile.userId,
      set: { spokenLanguages: languages },
    });
}
