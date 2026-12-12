import { and, eq, gte, sql } from "drizzle-orm";
import {
  CHAT_FREE_DAILY_TOKENS,
  CHAT_FREE_MONTHLY_TOKENS,
  ChatTier,
  chatInflight,
  chatUsage,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";

/** Start of the current calendar month and day, UTC. */
function windows(now = new Date()): { month: Date; day: Date; nextMonth: Date } {
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return { month, day, nextMonth };
}

export type FreeQuota = {
  usedMonth: number;
  usedDay: number;
  limitMonth: number;
  limitDay: number;
  /** When the monthly quota resets. */
  resetsAt: Date;
};

/** Tokens a free account has spent this month and today. */
export async function freeQuota(userId: string): Promise<FreeQuota> {
  const { month, day, nextMonth } = windows();
  const tokens = sql<string>`COALESCE(SUM(${chatUsage.inputTokens} + ${chatUsage.outputTokens}), 0)`;
  const [row] = await db
    .select({
      month: tokens,
      day: sql<string>`COALESCE(SUM(${chatUsage.inputTokens} + ${chatUsage.outputTokens}) FILTER (WHERE ${chatUsage.createdAt} >= ${day.toISOString()}), 0)`,
    })
    .from(chatUsage)
    .where(
      and(
        eq(chatUsage.userId, userId),
        eq(chatUsage.tier, ChatTier.Free),
        gte(chatUsage.createdAt, month),
      ),
    );
  return {
    usedMonth: Number(row?.month ?? 0),
    usedDay: Number(row?.day ?? 0),
    limitMonth: CHAT_FREE_MONTHLY_TOKENS,
    limitDay: CHAT_FREE_DAILY_TOKENS,
    resetsAt: nextMonth,
  };
}

/** Whether a free account may ask another question now. A question started
 * under the limit may finish above it: the models cost nothing, so the quota
 * shares capacity rather than guarding money. */
export function freeQuotaLeft(q: FreeQuota): boolean {
  return q.usedMonth < q.limitMonth && q.usedDay < q.limitDay;
}

export async function recordChatUsage(row: {
  userId: string;
  tier: ChatTier;
  model: string;
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  costMicros: number;
}): Promise<void> {
  await db.insert(chatUsage).values(row);
}

/** How long a lock holds before it is considered abandoned. Longer than the
 * route's own time limit, so a live answer never loses it. */
const LOCK_MS = 6 * 60 * 1000;

/**
 * Take the account's one in-flight slot, or report it busy. Atomic in one
 * statement: the insert wins on an empty slot, the conditional update wins on
 * an expired one, and a live lock makes both do nothing.
 */
export async function acquireChatLock(userId: string): Promise<boolean> {
  const until = new Date(Date.now() + LOCK_MS);
  const rows = await db
    .insert(chatInflight)
    .values({ userId, until })
    .onConflictDoUpdate({
      target: chatInflight.userId,
      set: { until },
      setWhere: sql`${chatInflight.until} < now()`,
    })
    .returning({ userId: chatInflight.userId });
  return rows.length > 0;
}

export async function releaseChatLock(userId: string): Promise<void> {
  await db.delete(chatInflight).where(eq(chatInflight.userId, userId));
}
