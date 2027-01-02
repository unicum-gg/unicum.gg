/** Where one payment stands, as the settings' payment history shows it. */
export enum PaymentStatus {
  Paid = "paid",
  PartiallyRefunded = "partially_refunded",
  Refunded = "refunded",
}

/**
 * One payment an account made, pledge renewal, one-off donation or chat pack
 * alike, as `GET /api/account/payments` answers it.
 *
 * `receiptUrl` is Stripe's hosted receipt, which every charge has and which
 * offers its own PDF download. `invoicePdf` is set only where an invoice backs
 * the payment: every pledge renewal, and the single payments made once
 * Checkout was asked to create one. The one-off payments made before that have
 * a receipt and no invoice, and nothing can issue one after the fact.
 */
export type PaymentRow = {
  id: string;
  /** ISO 8601. */
  createdAt: string;
  amountCents: number;
  /** Lowercase ISO 4217, as Stripe writes it. */
  currency: string;
  status: PaymentStatus;
  receiptUrl: string | null;
  invoicePdf: string | null;
};
