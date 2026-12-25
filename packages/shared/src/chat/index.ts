// The AI chat's tiers, quotas and money rules. Client-safe and pure, so the
// API that enforces them and the page that explains them read one set of
// numbers.
//
// The rule every figure here serves: the chat never costs the site more than
// it brings in. The site runs at a loss (see `finance/expenses`), so there is
// no surplus to fund a free tier with money, and the free tier runs on
// zero-priced models only. A supporter's paid usage is bounded by a share of
// what their own payments netted, and the rest of each payment still goes to
// the bills.

export * from "./ask";
export * from "./models";
export * from "./offer";
export * from "./suggestions";
export * from "./tools";
export * from "./web";

/** A reader's verdict on an answer. */
export enum ChatFeedback {
  Up = "up",
  Down = "down",
}

export function isChatFeedback(value: unknown): value is ChatFeedback {
  return value === ChatFeedback.Up || value === ChatFeedback.Down;
}

/** Which budget a request is drawn from, which also decides the models. */
export enum ChatTier {
  /** Any signed-in account, on zero-priced models, under a token quota. */
  Free = "free",
  /** Paid models, drawn from the credit the account's payments granted. */
  Supporter = "supporter",
}

/** Whether an untrusted value (a request body) names a tier. */
export function isChatTier(value: unknown): value is ChatTier {
  return (Object.values(ChatTier) as unknown[]).includes(value);
}

/** Tokens (input + output, every step) a free account may spend per calendar
 * month, UTC. The models cost nothing, so this bounds the shared capacity of
 * the free providers, not money. About fifty questions, measured. */
export const CHAT_FREE_MONTHLY_TOKENS = 2_000_000;

/** And per day, so one evening cannot use a month's share of the free
 * providers' rate limits. */
export const CHAT_FREE_DAILY_TOKENS = 300_000;

/** Share of a support payment's net (after Stripe's fee) credited to the
 * payer's chat balance, monthly pledge or one-off donation alike. The other
 * 75% goes to the bills, as before. */
export const CHAT_SUPPORT_SHARE = 0.25;

/** Share of a chat pack's net credited to the buyer. A pack is bought for the
 * chat, so it gives more of itself to it, and still leaves half to the bills. */
export const CHAT_PACK_SHARE = 0.5;

/**
 * How long a credit stays usable.
 *
 * A monthly pledge's allowance does not carry over: each renewal replaces the
 * month before it, whatever was left of it (see `grantChatCreditForCharge`).
 * It lasts a month on its own, plus a few days for a renewal Stripe retries
 * late, so a supporter is never left without one between two charges. A
 * one-off donation gives one month the same way. A pack lasts 90 days and is
 * only drawn once the month's allowance is spent.
 */
export const CHAT_MONTHLY_CREDIT_DAYS = 31;
export const CHAT_MONTHLY_GRACE_DAYS = 3;
export const CHAT_DONATION_CREDIT_DAYS = 31;
export const CHAT_PACK_CREDIT_DAYS = 90;

/** The pack amounts the page offers, in euros (each at least the support
 * floor, since a pack is a one-off support payment). */
export const CHAT_PACK_PRESETS_EUR = [3, 5, 10, 20] as const;

/** Stripe's fee assumed when crediting, deliberately the dearest card case it
 * charges us (non-EEA cards), so a credit is never computed on money that did
 * not reach the account. */
export const CHAT_STRIPE_FEE_RATE = 0.0325;
export const CHAT_STRIPE_FEE_FIXED_CENTS = 25;

/** EUR to USD is read from the live rates, then reduced by this margin, so a
 * currency move between the payment and the spend cannot make a credit worth
 * more than what was paid. Without a live rate, 1.0 is used, which
 * undervalues the euro and errs the same way. */
export const CHAT_FX_SAFETY = 0.95;
export const CHAT_FX_FALLBACK_EUR_USD = 1;

/** USD amounts are held in micro-dollars, integers, so sums never round. */
export const USD_MICROS = 1_000_000;

/**
 * The price a "token" is shown at. Credit is held in dollars, because a model's
 * input, cached input and output tokens all cost differently, while a reader
 * thinks in tokens. One displayed token is what the default supporter model
 * charges per token on a typical question, measured over the model bench (mostly
 * input, some cached, a little output). A model priced above it consumes the
 * displayed quota faster, which the model picker says.
 */
export const CHAT_DISPLAY_USD_PER_MILLION_TOKENS = 0.1;

/** Credit in micro-dollars as displayed tokens. */
export function microsToDisplayTokens(micros: number): number {
  return Math.floor((micros / USD_MICROS / CHAT_DISPLAY_USD_PER_MILLION_TOKENS) * 1e6);
}

/** Net euro cents a payment leaves once Stripe's fee is taken (estimated at
 * the dearest card rate, see `CHAT_STRIPE_FEE_RATE`). */
export function netAfterStripeCents(amountCents: number): number {
  return Math.max(
    0,
    Math.floor(amountCents * (1 - CHAT_STRIPE_FEE_RATE) - CHAT_STRIPE_FEE_FIXED_CENTS),
  );
}

/** Credit, in micro-dollars, granted for a payment. */
export function chatCreditForPayment(opts: {
  amountCents: number;
  share: number;
  eurUsd: number;
}): number {
  const netEur = netAfterStripeCents(opts.amountCents) / 100;
  return Math.floor(netEur * opts.share * opts.eurUsd * CHAT_FX_SAFETY * USD_MICROS);
}

/**
 * The paid usage a payment is guaranteed to give, as displayed tokens: what
 * the pages promise before anyone pays. Computed at the fallback exchange
 * rate, which undervalues the euro, so it is a floor ("at least") that the
 * credit actually granted at the day's rate always meets.
 */
export function chatTokensAtLeast(amountCents: number, share: number): number {
  return microsToDisplayTokens(
    chatCreditForPayment({ amountCents, share, eurUsd: CHAT_FX_FALLBACK_EUR_USD }),
  );
}

/** Longest message a reader may send, in characters. */
export const CHAT_MAX_INPUT_CHARS = 4_000;

/** Conversations listed in the sidebar. */
export const CHAT_CONVERSATIONS_LIMIT = 100;
