import { and, asc, eq, gt, ne, sql } from "drizzle-orm";
import {
  CHAT_DONATION_CREDIT_DAYS,
  CHAT_FX_FALLBACK_EUR_USD,
  CHAT_MONTHLY_CREDIT_DAYS,
  CHAT_MONTHLY_GRACE_DAYS,
  CHAT_PACK_CREDIT_DAYS,
  CHAT_PACK_SHARE,
  CHAT_SUPPORT_SHARE,
  ChatCreditSource,
  chatCredit,
  chatCreditForPayment,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { getExchangeRates } from "@unicum.gg/core/finance";

const DAY_MS = 86_400_000;

/** Euro to dollar at today's rate, or the conservative fallback. */
async function eurUsd(): Promise<number> {
  const rate = (await getExchangeRates())?.rates.USD;
  return typeof rate === "number" && rate > 0 ? rate : CHAT_FX_FALLBACK_EUR_USD;
}

/**
 * Credit a payment to its payer's chat balance. Called from the Stripe webhook
 * right after the payment reaches the support ledger, so a credit exists only
 * for money that was actually collected. Idempotent on the charge: Stripe
 * redelivers webhooks, and the second delivery must not pay out twice.
 *
 * A monthly pledge's renewal REPLACES the month before it: whatever was left
 * of the previous allowance is zeroed in the same transaction, so nothing
 * carries over from one month to the next. A donation gives one month; a pack
 * lasts 90 days and is untouched by a renewal.
 */
export async function grantChatCreditForCharge(opts: {
  chargeId: string;
  userId: string;
  amountCents: number;
  source: ChatCreditSource;
  /** When the charge was made, which the month runs from. */
  chargedAt?: Date;
}): Promise<void> {
  const pack = opts.source === ChatCreditSource.Pack;
  const micros = chatCreditForPayment({
    amountCents: opts.amountCents,
    share: pack ? CHAT_PACK_SHARE : CHAT_SUPPORT_SHARE,
    eurUsd: await eurUsd(),
  });
  if (micros <= 0) return;
  const from = opts.chargedAt ?? new Date();
  const days =
    opts.source === ChatCreditSource.Subscription
      ? CHAT_MONTHLY_CREDIT_DAYS + CHAT_MONTHLY_GRACE_DAYS
      : pack
        ? CHAT_PACK_CREDIT_DAYS
        : CHAT_DONATION_CREDIT_DAYS;
  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(chatCredit)
      .values({
        userId: opts.userId,
        source: opts.source,
        chargeId: opts.chargeId,
        grantedMicros: micros,
        remainingMicros: micros,
        expiresAt: new Date(from.getTime() + days * DAY_MS),
        createdAt: from,
      })
      .onConflictDoNothing({ target: chatCredit.chargeId })
      .returning({ id: chatCredit.id });
    // A redelivered webhook inserts nothing and must not zero the month it
    // already granted.
    const id = inserted[0]?.id;
    if (id === undefined || opts.source !== ChatCreditSource.Subscription) return;
    await tx
      .update(chatCredit)
      .set({ remainingMicros: 0 })
      .where(
        and(
          eq(chatCredit.userId, opts.userId),
          eq(chatCredit.source, ChatCreditSource.Subscription),
          ne(chatCredit.id, id),
          gt(chatCredit.remainingMicros, 0),
        ),
      );
  });
}

/**
 * Take back the share of a credit a refund covers. Stripe reports the
 * cumulative refund on the charge, so this scales the grant by what is left of
 * the payment and caps the remainder at it. What was already spent before the
 * refund stays spent: that is the one loss the design accepts, bounded by the
 * credit's share of the payment.
 */
export async function adjustChatCreditForRefund(opts: {
  chargeId: string;
  amountCents: number;
  refundedCents: number;
}): Promise<void> {
  if (opts.amountCents <= 0) return;
  const kept = Math.max(0, 1 - opts.refundedCents / opts.amountCents);
  await db
    .update(chatCredit)
    .set({
      remainingMicros: sql`LEAST(${chatCredit.remainingMicros}, FLOOR(${chatCredit.grantedMicros} * ${kept})::bigint)`,
    })
    .where(eq(chatCredit.chargeId, opts.chargeId));
}

export type ChatCreditBalance = {
  /** Everything spendable, micro-dollars. */
  micros: number;
  /** The month's allowance (a pledge's or a donation's) and when it lapses. */
  monthlyMicros: number;
  /** What that allowance started at, for the gauge. */
  monthlyGrantedMicros: number;
  monthlyExpiry: Date | null;
  /** Packs, and when the soonest of them lapses. */
  packMicros: number;
  packExpiry: Date | null;
};

/** Spendable credit right now, split the way it is spent: the month's
 * allowance first, then packs. */
export async function chatCreditBalance(userId: string): Promise<ChatCreditBalance> {
  const isPack = sql`${chatCredit.source} = ${ChatCreditSource.Pack}`;
  const [row] = await db
    .select({
      monthly: sql<string>`COALESCE(SUM(${chatCredit.remainingMicros}) FILTER (WHERE NOT ${isPack}), 0)`,
      monthlyGranted: sql<string>`COALESCE(SUM(${chatCredit.grantedMicros}) FILTER (WHERE NOT ${isPack}), 0)`,
      monthlyExpiry: sql<Date | null>`MAX(${chatCredit.expiresAt}) FILTER (WHERE NOT ${isPack})`,
      pack: sql<string>`COALESCE(SUM(${chatCredit.remainingMicros}) FILTER (WHERE ${isPack}), 0)`,
      packExpiry: sql<Date | null>`MIN(${chatCredit.expiresAt}) FILTER (WHERE ${isPack})`,
    })
    .from(chatCredit)
    .where(
      and(
        eq(chatCredit.userId, userId),
        gt(chatCredit.expiresAt, sql`now()`),
        gt(chatCredit.remainingMicros, 0),
      ),
    );
  const monthlyMicros = Number(row?.monthly ?? 0);
  const packMicros = Number(row?.pack ?? 0);
  return {
    micros: monthlyMicros + packMicros,
    monthlyMicros,
    monthlyGrantedMicros: Number(row?.monthlyGranted ?? 0),
    monthlyExpiry: row?.monthlyExpiry ? new Date(row.monthlyExpiry) : null,
    packMicros,
    packExpiry: row?.packExpiry ? new Date(row.packExpiry) : null,
  };
}

/**
 * Debit what an answer cost, the month's allowance before any pack, in one
 * transaction with the rows locked so two settlements cannot both read the
 * same remainder. Cannot overdraw: the request only ran because its worst case
 * fitted in the balance, and only one runs per account at a time.
 */
export async function debitChatCredit(userId: string, costMicros: number): Promise<void> {
  if (costMicros <= 0) return;
  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: chatCredit.id, remaining: chatCredit.remainingMicros })
      .from(chatCredit)
      .where(
        and(
          eq(chatCredit.userId, userId),
          gt(chatCredit.expiresAt, sql`now()`),
          gt(chatCredit.remainingMicros, 0),
        ),
      )
      // The month's allowance (and a donation's) first, packs last: a pack is
      // only drawn once the allowance is spent, whichever expires first.
      .orderBy(
        asc(sql`CASE WHEN ${chatCredit.source} = ${ChatCreditSource.Pack} THEN 1 ELSE 0 END`),
        asc(chatCredit.expiresAt),
        asc(chatCredit.id),
      )
      .for("update");
    let left = costMicros;
    for (const row of rows) {
      if (left <= 0) break;
      const take = Math.min(left, Number(row.remaining));
      await tx
        .update(chatCredit)
        .set({ remainingMicros: sql`${chatCredit.remainingMicros} - ${take}` })
        .where(eq(chatCredit.id, row.id));
      left -= take;
    }
    if (left > 0) {
      // Only reachable if the reservation was wrong. Logged loudly rather than
      // thrown: the answer was delivered, and the provider-side key budget is
      // what bounds the money either way.
      console.error(`[chat] credit overdraw of ${left} micros for ${userId}`);
    }
  });
}
