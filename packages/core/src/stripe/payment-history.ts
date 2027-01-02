import type Stripe from "stripe";
import { type PaymentRow, PaymentStatus } from "@unicum.gg/shared/support/payment-history";

function idOf(ref: string | { id: string } | null | undefined): string | null {
  if (!ref) return null;
  return typeof ref === "string" ? ref : ref.id;
}

/**
 * The invoice PDF behind each payment intent, read from the invoices' payments.
 *
 * Charges no longer name their invoice in the API version we run, so the link
 * is walked from the other side: an invoice lists the payments that settled
 * it. Those payments name a payment intent, a charge, or both, so both keys
 * point at the same PDF. Needs the invoices listed with `data.payments`
 * expanded, since Stripe leaves that list out by default.
 */
export function invoicePdfsByPayment(invoices: readonly Stripe.Invoice[]): Map<string, string> {
  const pdfs = new Map<string, string>();
  for (const invoice of invoices) {
    if (!invoice.invoice_pdf) continue;
    for (const paid of invoice.payments?.data ?? []) {
      const intent = idOf(paid.payment?.payment_intent);
      const charge = idOf(paid.payment?.charge);
      if (intent) pdfs.set(intent, invoice.invoice_pdf);
      if (charge) pdfs.set(charge, invoice.invoice_pdf);
    }
  }
  return pdfs;
}

/**
 * One charge as a row of the payment history, or null for a charge that never
 * took money (declined, pending), which has nothing to download and would read
 * as a payment the account made.
 */
export function paymentRow(
  charge: Stripe.Charge,
  invoicePdfs: ReadonlyMap<string, string>,
): PaymentRow | null {
  if (!charge.paid || charge.status !== "succeeded") return null;
  const status = charge.refunded
    ? PaymentStatus.Refunded
    : charge.amount_refunded > 0
      ? PaymentStatus.PartiallyRefunded
      : PaymentStatus.Paid;
  const intent = idOf(charge.payment_intent);
  return {
    id: charge.id,
    createdAt: new Date(charge.created * 1000).toISOString(),
    amountCents: charge.amount,
    currency: charge.currency,
    status,
    receiptUrl: charge.receipt_url ?? null,
    invoicePdf: (intent && invoicePdfs.get(intent)) || invoicePdfs.get(charge.id) || null,
  };
}
