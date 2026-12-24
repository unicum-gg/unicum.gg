import type { SupportMode } from "@unicum.gg/shared";

/**
 * Every event the site reports, named in GA4's snake_case and, where GA4 has
 * a recommended event for the same thing (`sign_up`, `begin_checkout`,
 * `purchase`), under that exact name, so its built-in reports pick them up
 * with no mapping on either side.
 *
 * Kept deliberately short. Umami's plan bills each event AND each property
 * (see `components/script/pageview-gate`), so an event belongs here only when
 * it is rare and answers a question about money or sign-ups: a per-page or
 * per-gesture event would spend the month's budget in days.
 */
export enum AnalyticsEvent {
  /** A Wargaming login that created the account. */
  SignUp = "sign_up",
  /** A reader handed to Stripe: a pledge, a donation or a chat pack. */
  BeginCheckout = "begin_checkout",
  /** Stripe sent the reader back with the payment made. */
  Purchase = "purchase",
  /** Stripe sent the reader back without paying. */
  CheckoutCancel = "checkout_cancel",
  /** The chat pack dialog was opened. */
  ChatPackOpen = "chat_pack_open",
  /** The assistant refused a question on a quota or on spent credit. */
  ChatQuotaReached = "chat_quota_reached",
}

/** Which limit stopped the assistant. */
export enum ChatQuota {
  Daily = "daily",
  Monthly = "monthly",
  Credit = "credit",
}

/** What each event carries. Money is in currency units (GA4's `value`), not cents. */
export interface AnalyticsEventProps {
  [AnalyticsEvent.SignUp]: { method: string };
  [AnalyticsEvent.BeginCheckout]: { mode: SupportMode; value: number; currency: string };
  [AnalyticsEvent.Purchase]: {
    mode: SupportMode;
    value?: number;
    currency: string;
    transaction_id?: string;
  };
  [AnalyticsEvent.CheckoutCancel]: { mode?: SupportMode };
  [AnalyticsEvent.ChatPackOpen]: Record<string, never>;
  [AnalyticsEvent.ChatQuotaReached]: { quota: ChatQuota };
}

/** The flat shape every sink receives, undefined values already dropped. */
export type AnalyticsProps = Record<string, string | number | boolean>;

/**
 * The events that carry where the reader first came from: the ones a question
 * like "where did this donation come from" is asked about. Not the others,
 * since each property is billed.
 */
export const ATTRIBUTED_EVENTS: ReadonlySet<AnalyticsEvent> = new Set([
  AnalyticsEvent.SignUp,
  AnalyticsEvent.BeginCheckout,
  AnalyticsEvent.Purchase,
]);
