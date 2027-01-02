import { and, eq, inArray, sql } from "drizzle-orm";
import { loadoutPrivacy } from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { prepared } from "@unicum.gg/core/db/prepared";

/**
 * Whether this player shows their battle list to themselves alone.
 *
 * Read on every request for a player's battles, so it is a primary-key lookup
 * on a table holding one row per player who ever made a privacy choice.
 */
/** Prepared once: `loadout_privacy` is global, so there is no region to key on. */
const hiddenFor = prepared(() =>
  db
    .select({ battlesHidden: loadoutPrivacy.battlesHidden })
    .from(loadoutPrivacy)
    .where(eq(loadoutPrivacy.wargamingAccount, sql.placeholder("wargamingAccount")))
    .limit(1)
    .prepare("loadout_privacy_hidden"),
);

export async function isBattlesHidden(
  wargamingAccount: string,
): Promise<boolean> {
  const [row] = await hiddenFor().execute({ wargamingAccount });
  return row?.battlesHidden ?? false;
}

/**
 * Record this player's choice about showing their battle list.
 *
 * A first row written for this reason must not hide the loadouts as a side
 * effect, which the column's own default would do, so `hidden` is named on the
 * insert and left alone on the update.
 */
export async function setBattlesHidden(
  wargamingAccount: string,
  userId: string,
  battlesHidden: boolean,
): Promise<void> {
  await db
    .insert(loadoutPrivacy)
    .values({
      wargamingAccount,
      userId,
      hidden: false,
      battlesHidden,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: loadoutPrivacy.wargamingAccount,
      set: { battlesHidden, userId, updatedAt: new Date() },
    });
}

/** Which of these accounts keep their battle list to themselves, in one read. */
export async function battlesHiddenAmong(
  region: string,
  accountIds: number[],
): Promise<Set<number>> {
  if (accountIds.length === 0) return new Set();
  const rows = await db
    .select({ account: loadoutPrivacy.wargamingAccount })
    .from(loadoutPrivacy)
    .where(
      and(
        inArray(
          loadoutPrivacy.wargamingAccount,
          accountIds.map((id) => `${region}-${id}`),
        ),
        eq(loadoutPrivacy.battlesHidden, true),
      ),
    );
  return new Set(rows.map((row) => Number(row.account.split("-")[1])));
}
