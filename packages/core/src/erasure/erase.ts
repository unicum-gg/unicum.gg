import { and, asc, eq, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import type { Region } from "@unicum.gg/wargaming";
import { accountErasures, ErasureReason, playerNameHistoryByRegion, playersByRegion } from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { deleteReplay } from "@unicum.gg/core/battles/replays";
import { replayObjectKeys } from "@unicum.gg/core/battles/replay-objects";
import { bustPlayerDetailCache } from "@unicum.gg/core/players/detail-cache";
import { CONFIRMATION_DELAY_MS } from "./detect";
import { REGIONAL_TARGETS } from "./plan";
import {
  globalStatements,
  idArray,
  profileNames,
  regionalStatement,
  signedInAccountsQuery,
} from "./statements";

/**
 * The registry of erased accounts, and the erasure itself.
 *
 * An erasure is one transaction per batch: every table in `REGIONAL_TARGETS`
 * and every global step, then the row marked erased. Either the whole batch
 * is gone or none of it is, so a failure leaves the rows confirmed and the
 * next tick tries again. The stored replay files follow once the transaction
 * has committed, since a bucket cannot take part in it.
 */

/** Accounts per transaction: every table is one statement for the whole
 * batch, so this bounds the rows one transaction holds locks on. */
export const ERASE_BATCH = 200;

/** Rows per insert into the registry. */
const RECORD_CHUNK = 1_000;

/**
 * Records the accounts a Wargaming deletion request names, confirmed on
 * arrival, for each realm the request can concern.
 *
 * A request carries no realm, and an id can exist on more than one, so it is
 * recorded on each: the guard then holds wherever the account might surface,
 * including on a realm where we never held it. A row the sweep had already
 * found is upgraded to the request, which is the stronger reason.
 */
export async function recordRequested(
  regions: readonly Region[],
  accountIds: readonly number[],
  source: string,
): Promise<void> {
  const unique = [...new Set(accountIds)];
  for (const region of regions) {
    for (let i = 0; i < unique.length; i += RECORD_CHUNK) {
      const now = new Date();
      await db
        .insert(accountErasures)
        .values(
          unique.slice(i, i + RECORD_CHUNK).map((accountId) => ({
            region,
            accountId,
            reason: ErasureReason.WargamingRequest,
            source,
            confirmedAt: now,
          })),
        )
        .onConflictDoUpdate({
          target: [accountErasures.region, accountErasures.accountId],
          set: {
            reason: ErasureReason.WargamingRequest,
            source: sql`excluded.source`,
            confirmedAt: sql`coalesce(${accountErasures.confirmedAt}, excluded.confirmed_at)`,
          },
        });
    }
  }
}

/** Records the sweep's first reading of accounts that read as erased. Returns
 * how many were new. */
export async function recordCandidates(
  region: Region,
  accountIds: readonly number[],
): Promise<number> {
  if (accountIds.length === 0) return 0;
  const rows = await db
    .insert(accountErasures)
    .values(
      accountIds.map((accountId) => ({
        region,
        accountId,
        reason: ErasureReason.WipedUpstream,
        source: "sweep",
      })),
    )
    .onConflictDoNothing()
    .returning({ accountId: accountErasures.accountId });
  return rows.length;
}

/** Candidates whose first reading is old enough for the confirming one. */
export async function dueCandidates(region: Region, limit: number): Promise<number[]> {
  const rows = await db
    .select({ accountId: accountErasures.accountId })
    .from(accountErasures)
    .where(
      and(
        eq(accountErasures.region, region),
        isNull(accountErasures.confirmedAt),
        lte(accountErasures.detectedAt, new Date(Date.now() - CONFIRMATION_DELAY_MS)),
      ),
    )
    .orderBy(asc(accountErasures.detectedAt))
    .limit(limit);
  return rows.map((r) => r.accountId);
}

/** The second reading agreed: the candidates become erasures. */
export async function confirmCandidates(region: Region, accountIds: readonly number[]): Promise<void> {
  if (accountIds.length === 0) return;
  await db
    .update(accountErasures)
    .set({ confirmedAt: new Date() })
    .where(
      and(
        eq(accountErasures.region, region),
        inArray(accountErasures.accountId, [...accountIds]),
        isNull(accountErasures.confirmedAt),
      ),
    );
}

/** The second reading disagreed: the account is in use after all. */
export async function dropCandidates(region: Region, accountIds: readonly number[]): Promise<void> {
  if (accountIds.length === 0) return;
  await db
    .delete(accountErasures)
    .where(
      and(
        eq(accountErasures.region, region),
        inArray(accountErasures.accountId, [...accountIds]),
        isNull(accountErasures.confirmedAt),
      ),
    );
}

/** Which of these ids we hold a player row for on this realm. */
export async function heldAccountIds(region: Region, accountIds: readonly number[]): Promise<number[]> {
  const players = playersByRegion[region];
  const held: number[] = [];
  for (let i = 0; i < accountIds.length; i += 5_000) {
    const rows = await db
      .select({ accountId: players.accountId })
      .from(players)
      .where(inArray(players.accountId, accountIds.slice(i, i + 5_000)));
    held.push(...rows.map((r) => r.accountId));
  }
  return held;
}

export type PendingErasure = { accountId: number; reason: ErasureReason };

/** Confirmed accounts not erased yet, oldest confirmation first. */
export async function pendingErasures(region: Region, limit: number): Promise<PendingErasure[]> {
  const rows = await db
    .select({ accountId: accountErasures.accountId, reason: accountErasures.reason })
    .from(accountErasures)
    .where(
      and(
        eq(accountErasures.region, region),
        isNotNull(accountErasures.confirmedAt),
        isNull(accountErasures.erasedAt),
      ),
    )
    .orderBy(asc(accountErasures.confirmedAt))
    .limit(limit);
  return rows.map((r) => ({ accountId: r.accountId, reason: r.reason as ErasureReason }));
}

export type ErasureOutcome = {
  /** Accounts in the batch. */
  accounts: number;
  /** Of which we held a player row for. */
  held: number;
  /** Rows deleted or scrubbed across every table. */
  rows: number;
  /** Stored replay files removed (each with its decoded answers). */
  replays: number;
  /** Signed-in accounts linked to one of them, `<region>-<id>`: not erased
   * here (see `EXEMPT_COLUMNS`), reported for a person to handle. */
  signedIn: string[];
  /** The nicknames the erased accounts carried, current and former, whose
   * cached pages go. */
  nicknames: string[];
};

/** Thrown to roll a dry run back, carrying what it would have done. */
class DryRun extends Error {
  constructor(readonly outcome: ErasureOutcome) {
    super("dry run");
  }
}

/**
 * Erases one batch of accounts on one realm.
 *
 * `dryRun` runs every statement and rolls the transaction back, so it reports
 * exactly what would go and changes nothing. `register` records the accounts
 * as confirmed inside the same transaction first, which is what lets a dry run
 * preview accounts that are not in the registry yet (the battles trigger only
 * scrubs confirmed accounts).
 */
export async function eraseAccounts(
  region: Region,
  accountIds: readonly number[],
  opts: { dryRun?: boolean; register?: { reason: ErasureReason; source: string } } = {},
): Promise<ErasureOutcome> {
  const ids = [...new Set(accountIds)];
  const outcome: ErasureOutcome = { accounts: ids.length, held: 0, rows: 0, replays: 0, signedIn: [], nicknames: [] };
  if (ids.length === 0) return outcome;
  const players = playersByRegion[region];
  let replayKeys: string[] = [];
  let nicknames: string[] = [];

  try {
    await db.transaction(async (tx) => {
      if (opts.register) {
        await tx
          .insert(accountErasures)
          .values(
            ids.map((accountId) => ({
              region,
              accountId,
              reason: opts.register!.reason,
              source: opts.register!.source,
              confirmedAt: new Date(),
            })),
          )
          .onConflictDoUpdate({
            target: [accountErasures.region, accountErasures.accountId],
            set: { confirmedAt: sql`coalesce(${accountErasures.confirmedAt}, now())` },
          });
      }

      const history = playerNameHistoryByRegion[region];
      const held = await tx
        .select({
          id: players.id,
          nickname: players.nickname,
          // Read here because the history goes with the account: a page opened
          // under a former name is cached under it (`profileNames`).
          former: sql<string[] | null>`(SELECT array_agg(${history.nickname}) FROM ${history}
            WHERE ${history.accountId} = ${players.accountId})`,
        })
        .from(players)
        .where(inArray(players.accountId, ids));
      outcome.held = held.length;
      nicknames = profileNames(held);
      outcome.nicknames = nicknames;
      const playerIds = held.map((p) => p.id);

      for (const target of REGIONAL_TARGETS) {
        const statement = regionalStatement(region, target, ids, playerIds);
        if (!statement) continue;
        const result = await tx.execute(statement);
        outcome.rows += result.count ?? 0;
      }
      for (const statement of globalStatements(region, ids)) {
        const result = await tx.execute(statement);
        outcome.rows += result.count ?? 0;
      }

      const replays = await tx.execute<{ key: string }>(sql`
        DELETE FROM battle_replays
        WHERE region = ${region} AND account_id = ANY(${idArray(ids, "bigint")})
        RETURNING key`);
      replayKeys = [...replays].map((r) => r.key).filter(Boolean);
      outcome.replays = replayKeys.length;
      outcome.rows += replayKeys.length;

      const signedIn = await tx.execute<{ account_id: string }>(signedInAccountsQuery(region, ids));
      outcome.signedIn = [...signedIn].map((r) => r.account_id);

      await tx
        .update(accountErasures)
        .set({ erasedAt: new Date() })
        .where(and(eq(accountErasures.region, region), inArray(accountErasures.accountId, ids)));

      if (opts.dryRun) throw new DryRun({ ...outcome });
    });
  } catch (err) {
    if (err instanceof DryRun) return err.outcome;
    throw err;
  }

  // After the commit: the rows no longer point at these objects whatever
  // happens here, so a delete that fails leaves an orphan in the bucket and is
  // logged rather than undoing the erasure.
  for (const key of replayKeys) {
    const results = await Promise.all(
      replayObjectKeys(key).map((k) => deleteReplay(k).catch(() => false)),
    );
    if (!results.every(Boolean)) console.error(`[erasure] ${region}: replay ${key} not fully deleted`);
  }
  for (const nickname of nicknames) bustPlayerDetailCache(region, nickname);
  return outcome;
}

/**
 * Why this account is erased or held out, or null when it is not.
 *
 * Confirmed rows only, like the database guard: a candidate the sweep has read
 * once is an account in use as far as anything else is concerned.
 */
export async function erasureReasonOf(region: Region, accountId: number): Promise<ErasureReason | null> {
  const [row] = await db
    .select({ reason: accountErasures.reason })
    .from(accountErasures)
    .where(
      and(
        eq(accountErasures.region, region),
        eq(accountErasures.accountId, accountId),
        isNotNull(accountErasures.confirmedAt),
      ),
    );
  return (row?.reason as ErasureReason | undefined) ?? null;
}

/**
 * A player removes their own profile: recorded and erased at once, with no
 * day's wait, since the sign-in already proved the account is theirs.
 *
 * Their own login is what the erasure would report as a signed-in account to
 * close by hand, and it is exactly what must stay: they are still a user of the
 * site, only no longer on it. If the erasure fails the row stays confirmed and
 * the next tick of the cron finishes it, so the removal has been made either
 * way (the profile answers 410 from the row alone) and the failure is only
 * logged. Returns the nicknames whose pages must be refreshed.
 */
export async function removeProfile(region: Region, accountId: number): Promise<string[]> {
  await db
    .insert(accountErasures)
    .values({
      region,
      accountId,
      reason: ErasureReason.Objection,
      source: "settings",
      confirmedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [accountErasures.region, accountErasures.accountId],
      // A candidate the sweep had read once becomes the player's own choice;
      // a deletion Wargaming requested stays what it is.
      set: {
        reason: sql`CASE WHEN ${accountErasures.confirmedAt} IS NULL
          THEN ${ErasureReason.Objection} ELSE ${accountErasures.reason} END`,
        confirmedAt: sql`coalesce(${accountErasures.confirmedAt}, now())`,
      },
    });
  try {
    return (await eraseAccounts(region, [accountId])).nicknames;
  } catch (err) {
    console.error(`[erasure] ${region}: removal of ${accountId} recorded, erasure left to the cron:`, err);
    return [];
  }
}

/**
 * The player shows their profile again. Only a removal of their own can be
 * undone: an account Wargaming deleted or emptied stays erased. Returns
 * whether anything was lifted.
 *
 * Nothing is restored, there being nothing left to restore: the next visit to
 * the profile reads the account from Wargaming as it would any player never
 * seen before, and the history starts again from there.
 */
export async function restoreProfile(region: Region, accountId: number): Promise<boolean> {
  const rows = await db
    .delete(accountErasures)
    .where(
      and(
        eq(accountErasures.region, region),
        eq(accountErasures.accountId, accountId),
        eq(accountErasures.reason, ErasureReason.Objection),
      ),
    )
    .returning({ accountId: accountErasures.accountId });
  return rows.length > 0;
}

