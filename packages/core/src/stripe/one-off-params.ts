import type Stripe from "stripe";

/** Set on a chat pack's payment intent, which is how the webhook tells a pack
 * from a plain one-off donation: both are single payments on the same product. */
export const CHAT_PACK_PURPOSE = "chat_pack";

/**
 * What a single-payment Checkout session adds to a pledge's: the payment
 * intent's metadata and a post-payment invoice.
 *
 * The metadata is how the webhook attributes the charge and tells a pack from
 * a donation, a single payment producing no subscription to read either from.
 *
 * The invoice is what makes the payment exist in the billing portal at all:
 * the portal lists invoices and nothing else, and Checkout creates none for a
 * one-off payment unless asked, so a one-off donor opening the portal found an
 * empty history. It also sends them the invoice PDF by email. Stripe bills it
 * at 0.4% of the payment, capped at $2 (4 cents on a 10 EUR donation).
 */
export function oneOffSessionParams(
  userId: string,
  pack: boolean,
): Pick<Stripe.Checkout.SessionCreateParams, "payment_intent_data" | "invoice_creation"> {
  return {
    payment_intent_data: {
      metadata: { userId, ...(pack ? { purpose: CHAT_PACK_PURPOSE } : {}) },
    },
    invoice_creation: { enabled: true },
  };
}
