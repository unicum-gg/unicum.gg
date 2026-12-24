import { isSupportMode } from "@unicum.gg/shared";
import { AnalyticsEvent } from "./events";
import { track } from ".";

/** The currency every checkout is charged in (`createSupportCheckout`). */
export const CHECKOUT_CURRENCY = "EUR";

/** The query parameters Stripe's return URLs carry (`app/api/stripe/checkout`). */
export const CHECKOUT_RETURN_PARAMS = ["status", "support", "amount", "session_id"] as const;

/**
 * Reports the outcome of a checkout from the query string Stripe sent the
 * reader back with. The caller strips those parameters right after, so a
 * reload does not report the same payment twice; the session id is passed as
 * GA4's `transaction_id`, which dedupes it there even if it does.
 */
export function trackCheckoutReturn(params: URLSearchParams): void {
  const status = params.get("status");
  const rawMode = params.get("support");
  const mode = isSupportMode(rawMode) ? rawMode : undefined;
  if (status === "success" && mode) {
    const cents = Number(params.get("amount"));
    track(AnalyticsEvent.Purchase, {
      mode,
      value: Number.isFinite(cents) && cents > 0 ? cents / 100 : undefined,
      currency: CHECKOUT_CURRENCY,
      transaction_id: params.get("session_id") ?? undefined,
    });
  } else if (status === "canceled") {
    track(AnalyticsEvent.CheckoutCancel, { mode });
  }
}
