import useSWR from "swr";
import type { PaymentRow } from "@unicum.gg/shared";

/** The settings' payment history, read from Stripe through our own endpoint. */
export const PAYMENT_HISTORY_KEY = "/api/account/payments";

/** What `GET /api/account/payments` answers. */
export type PaymentHistoryState = { payments: PaymentRow[] };

/**
 * The signed-in account's payments. `enabled` is off until the billing section
 * is open and the account has paid at all, since every read is a round trip to
 * Stripe.
 */
export function usePaymentHistory(enabled: boolean) {
  return useSWR<PaymentHistoryState>(enabled ? PAYMENT_HISTORY_KEY : null);
}
