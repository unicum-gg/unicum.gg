import { asc, eq, gt, inArray, isNotNull, sql } from "drizzle-orm";
import { AccountListSearchType, type Region } from "@unicum.gg/wargaming";
import {
  env,
  erasureSweepState,
  playersByRegion,
  RegionCapability,
  regionsWith,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { scheduleCron } from "@unicum.gg/core/cron/scheduler";
import { postChannelMessage } from "@unicum.gg/core/discord";
import { wg } from "@unicum.gg/core/wargaming/client";
import {
  breakerTripped,
  confirmedErasures,
  CONTROL_ACCOUNTS,
  controlsAnswered,
  controlsResolved,
  erasureSignal,
  ErasureSignal,
  namesToResolve,
  type AccountReading,
  type ErasureCandidate,
} from "./detect";
import {
  confirmCandidates,
  dropCandidates,
  dueCandidates,
  ERASE_BATCH,
  eraseAccounts,
  pendingErasures,
  recordCandidates,
} from "./erase";
import { emptyReport, loginsToClose, reportLines, type ErasureTickReport } from "./report";

/**
 * The erasure sweep: walks a realm's accounts, asks Wargaming about each, and
 * erases the ones it has deleted (see `detect.ts` for how that reads and why
 * it is trusted).
 *
 * One tick does three things in order: confirms the candidates whose first
 * reading is a day old, walks on from where the last tick stopped, and erases
 * what is confirmed. Bounded by a time budget, resumable through
 * `erasure_sweep_state`, so a redeploy costs a batch.
 *
 * What it costs Wargaming: one `account/info` per hundred accounts, plus one
 * `account/list` per hundred candidates, which are under 1% of them. Europe's
 * 2.66 million accounts are about 27,000 requests a pass, paced so a pass
 * takes a day or two rather than taking the realm's budget from the pipeline.
 */

/** Accounts per `account/info` request, Wargaming's ceiling less the control
 * accounts asked beside every batch (see `CONTROL_ACCOUNTS`). */
const BATCH = 100 - CONTROL_ACCOUNTS;

/** Names per `account/list` request, Wargaming's ceiling for an exact search. */
const NAMES_PER_SEARCH = 100;

/** Pause between two batches, so the pipeline sharing the realm's budget keeps
 * most of it. */
const BATCH_PAUSE_MS = 1_000;

/** How long one tick may run. */
export const TICK_BUDGET_MS = 20 * 60 * 1000;

/** Hourly, at a minute no other hourly job holds. */
const SCHEDULE = "20 * * * *";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type HeldAccount = { accountId: number; nickname: string };

/** What the realm answers for these accounts, absent ones read as no record. */
async function readAccounts(
  region: Region,
  accountIds: readonly number[],
): Promise<Map<number, AccountReading>> {
  const answered = await wg.region(region).api.wot.accounts.infoBatch({
    accountIds: [...accountIds],
    fields: ["account_id", "nickname", "statistics.all.battles"] as const,
  });
  const out = new Map<number, AccountReading>();
  for (const id of accountIds) {
    const info = answered.get(id);
    out.set(
      id,
      info ? { battles: info.statistics?.all?.battles ?? 0, nickname: info.nickname ?? "" } : null,
    );
  }
  return out;
}

/**
 * Every account id the realm answers for these names, exactly. Each search
 * carries the control accounts' names too and throws when it finds none of
 * them, since a search that answered nothing would otherwise read as no name
 * leading back to any account in it.
 */
async function resolveNames(
  region: Region,
  names: readonly string[],
  controls: readonly HeldAccount[],
): Promise<Set<number>> {
  const controlNames = [...new Set(controls.map((c) => c.nickname).filter(Boolean))];
  const controlIds = controls.map((c) => c.accountId);
  const chunk = NAMES_PER_SEARCH - controlNames.length;
  const resolved = new Set<number>();
  for (let i = 0; i < names.length; i += chunk) {
    const rows = await wg.region(region).api.wot.accounts.list({
      search: [...controlNames, ...names.slice(i, i + chunk)].join(","),
      type: AccountListSearchType.Exact,
      limit: NAMES_PER_SEARCH,
      fields: ["account_id"] as const,
    });
    const found = new Set(rows.map((r) => r.account_id));
    if (!controlsResolved(found, controlIds)) {
      throw new Error(`${region}: account/list found none of the live control accounts`);
    }
    for (const id of found) resolved.add(id);
  }
  return resolved;
}

/**
 * The accounts among `held` that read as erased AND that no name leads back
 * to: the two readings together, in two requests per hundred at most.
 */
export async function findErased(
  region: Region,
  held: readonly HeldAccount[],
  controls: readonly HeldAccount[],
): Promise<{
  signalled: number;
  erased: number[];
}> {
  if (held.length === 0) return { signalled: 0, erased: [] };
  const controlIds = controls.map((c) => c.accountId);
  const readings = await readAccounts(region, [...held.map((h) => h.accountId), ...controlIds]);
  if (!controlsAnswered(readings, controlIds)) {
    throw new Error(`${region}: account/info read every live control account as erased`);
  }
  const candidates: ErasureCandidate[] = [];
  for (const account of held) {
    const reading = readings.get(account.accountId) ?? null;
    if (erasureSignal(reading) === ErasureSignal.None) continue;
    candidates.push({
      accountId: account.accountId,
      names: [account.nickname, reading?.nickname ?? ""],
    });
  }
  if (candidates.length === 0) return { signalled: 0, erased: [] };
  const resolved = await resolveNames(region, namesToResolve(candidates), controls);
  return { signalled: candidates.length, erased: confirmedErasures(candidates, resolved) };
}

/** The stored nicknames of these accounts, for the name check. */
async function heldAccounts(region: Region, accountIds: readonly number[]): Promise<HeldAccount[]> {
  if (accountIds.length === 0) return [];
  const players = playersByRegion[region];
  const rows = await db
    .select({ accountId: players.accountId, nickname: players.nickname })
    .from(players)
    .where(inArray(players.accountId, [...accountIds]));
  const byId = new Map(rows.map((r) => [r.accountId, r.nickname]));
  // A candidate whose player row has gone since keeps an empty name, which
  // `confirmedErasures` never confirms on its own; the realm's own answer may
  // still carry one.
  return accountIds.map((accountId) => ({ accountId, nickname: byId.get(accountId) ?? "" }));
}

/**
 * The control accounts: the ones that played last, which are alive by any
 * reading. One indexed read a tick (`<region>_players_due_idx`).
 */
export async function liveControls(region: Region): Promise<HeldAccount[]> {
  const players = playersByRegion[region];
  return db
    .select({ accountId: players.accountId, nickname: players.nickname })
    .from(players)
    .where(isNotNull(players.lastBattleAt))
    .orderBy(sql`${players.lastBattleAt} DESC NULLS FIRST`, asc(players.lastSeenAt))
    .limit(CONTROL_ACCOUNTS);
}

/** The next batch of the walk, in account id order. */
export async function nextBatch(region: Region, cursor: number): Promise<HeldAccount[]> {
  const players = playersByRegion[region];
  return db
    .select({ accountId: players.accountId, nickname: players.nickname })
    .from(players)
    .where(gt(players.accountId, cursor))
    .orderBy(asc(players.accountId))
    .limit(BATCH);
}

async function readCursor(region: Region): Promise<number> {
  const [row] = await db
    .select({ cursor: erasureSweepState.cursor })
    .from(erasureSweepState)
    .where(eq(erasureSweepState.region, region));
  return row?.cursor ?? 0;
}

async function saveCursor(region: Region, cursor: number, passCompleted: boolean): Promise<void> {
  const now = new Date();
  await db
    .insert(erasureSweepState)
    .values({
      region,
      cursor,
      passStartedAt: cursor === 0 ? null : now,
      passCompletedAt: passCompleted ? now : null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: erasureSweepState.region,
      set: {
        cursor,
        // A pass starts on the first batch after the cursor was at zero.
        passStartedAt: sql`CASE WHEN ${erasureSweepState.cursor} = 0 AND ${cursor} > 0
          THEN now() ELSE ${erasureSweepState.passStartedAt} END`,
        passCompletedAt: passCompleted ? now : sql`${erasureSweepState.passCompletedAt}`,
        updatedAt: now,
      },
    });
}

/** Reads the day-old candidates again and settles them either way. */
async function confirmDue(
  region: Region,
  controls: readonly HeldAccount[],
  report: ErasureTickReport,
  deadline: number,
): Promise<void> {
  while (Date.now() < deadline) {
    const due = await dueCandidates(region, BATCH);
    if (due.length === 0) return;
    const { erased } = await findErased(region, await heldAccounts(region, due), controls);
    const confirmed = new Set(erased);
    await confirmCandidates(region, erased);
    await dropCandidates(
      region,
      due.filter((id) => !confirmed.has(id)),
    );
    report.confirmed += erased.length;
    report.cleared += due.length - erased.length;
    if (due.length < BATCH) return;
    await sleep(BATCH_PAUSE_MS);
  }
}

/** Walks on from the stored cursor, recording first readings. */
async function walk(
  region: Region,
  controls: readonly HeldAccount[],
  report: ErasureTickReport,
  deadline: number,
): Promise<void> {
  let cursor = await readCursor(region);
  while (Date.now() < deadline) {
    const batch = await nextBatch(region, cursor);
    if (batch.length === 0) {
      await saveCursor(region, 0, true);
      report.passCompleted = true;
      return;
    }
    const { erased } = await findErased(region, batch, controls);
    // Judged before recording, so the batch that trips it records nothing.
    if (breakerTripped(report.asked + batch.length, report.candidates + erased.length)) {
      report.asked += batch.length;
      report.candidates += erased.length;
      report.breaker = true;
      return;
    }
    report.asked += batch.length;
    report.candidates += await recordCandidates(region, erased);
    cursor = batch[batch.length - 1]!.accountId;
    await saveCursor(region, cursor, false);
    await sleep(BATCH_PAUSE_MS);
  }
}

/**
 * Erases what is confirmed, a batch per transaction.
 *
 * A batch that fails stops this pass and is said on Discord rather than thrown,
 * so the rest of the tick (confirming, walking) still runs: it is the oldest
 * batch, so it would otherwise be retried first and fail first on every tick,
 * and the realm's sweep would stop behind it with nothing said.
 */
export async function erasePending(
  region: Region,
  report: ErasureTickReport,
  deadline: number,
): Promise<void> {
  while (Date.now() < deadline) {
    const pending = await pendingErasures(region, ERASE_BATCH);
    if (pending.length === 0) return;
    let outcome;
    try {
      outcome = await eraseAccounts(
        region,
        pending.map((p) => p.accountId),
      );
    } catch (err) {
      report.failed = err instanceof Error ? err.message : String(err);
      console.error(`[erasure-${region}] batch failed:`, err);
      return;
    }
    for (const p of pending) {
      report.erased[p.reason] = (report.erased[p.reason] ?? 0) + 1;
    }
    report.rows += outcome.rows;
    report.replays += outcome.replays;
    report.signedIn.push(...loginsToClose(region, outcome.signedIn, pending));
  }
}

/** One tick on one realm. */
export async function sweepTick(
  region: Region,
  budgetMs: number = TICK_BUDGET_MS,
): Promise<ErasureTickReport> {
  const report = emptyReport(region);
  const deadline = Date.now() + budgetMs;
  // Erase what earlier ticks and imported requests confirmed first, so a
  // request is never held up behind a walk; then settle yesterday's
  // candidates, walk on, and erase what that confirmed.
  await erasePending(region, report, deadline);
  const controls = await liveControls(region);
  if (controls.length === 0) {
    // Nothing known alive to check the realm's answers against: read nothing.
    return report;
  }
  await confirmDue(region, controls, report, deadline);
  await walk(region, controls, report, deadline);
  await erasePending(region, report, deadline);
  return report;
}

async function say(line: string): Promise<void> {
  console.warn(line);
  const channel = env.DISCORD_ALERTS_CHANNEL_ID;
  if (!channel) return;
  try {
    await postChannelMessage(channel, line);
  } catch (err) {
    console.error("[erasure] alert not posted:", err);
  }
}

async function runTick(region: Region): Promise<void> {
  let report: ErasureTickReport;
  try {
    report = await sweepTick(region);
  } catch (err) {
    // A control account read as erased, or a request failed: nothing of this
    // tick's reading was recorded past the last batch that passed.
    await say(`🚨 [erasure] ${region}: tick stopped, ${err instanceof Error ? err.message : String(err)}`);
    return;
  }
  console.log(
    `[erasure-${region}] asked ${report.asked}, ${report.candidates} new candidate(s), ` +
      `${report.confirmed} confirmed, ${report.cleared} cleared, ` +
      `${Object.values(report.erased).reduce((a, b) => a + b, 0)} erased` +
      (report.passCompleted ? ", pass completed" : ""),
  );
  for (const line of reportLines(report)) await say(line);
}

/**
 * Production only, for the changelog's reason: `scheduleCron` skips the lease
 * in development, and every local checkout points at the production database,
 * so a dev server would run the sweep (and post its alerts) beside the worker.
 */
export function startAccountErasureCron(): void {
  if (process.env.NODE_ENV !== "production") {
    console.log("[erasure] not scheduled outside production");
    return;
  }
  for (const region of regionsWith(RegionCapability.AccountErasure)) {
    const name = `account-erasure-${region}`;
    if (scheduleCron(name, SCHEDULE, () => runTick(region))) {
      console.log(`[${name}] scheduled (${SCHEDULE})`);
    }
  }
}
