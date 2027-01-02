import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type Stripe from "stripe";
import { PaymentStatus } from "@unicum.gg/shared/support/payment-history";
import { invoicePdfsByPayment, paymentRow } from "./payment-history";

function charge(over: Partial<Stripe.Charge> = {}): Stripe.Charge {
  return {
    id: "ch_1",
    created: 1_767_225_600, // 2026-01-01T00:00:00Z
    amount: 1000,
    amount_refunded: 0,
    currency: "eur",
    paid: true,
    status: "succeeded",
    refunded: false,
    receipt_url: "https://pay.stripe.com/receipts/r1",
    payment_intent: "pi_1",
    ...over,
  } as Stripe.Charge;
}

function invoice(pdf: string | null, payments: object[]): Stripe.Invoice {
  return { invoice_pdf: pdf, payments: { data: payments } } as unknown as Stripe.Invoice;
}

describe("paymentRow", () => {
  test("reads a paid charge with its receipt", () => {
    assert.deepEqual(paymentRow(charge(), new Map()), {
      id: "ch_1",
      createdAt: "2026-01-01T00:00:00.000Z",
      amountCents: 1000,
      currency: "eur",
      status: PaymentStatus.Paid,
      receiptUrl: "https://pay.stripe.com/receipts/r1",
      invoicePdf: null,
    });
  });

  test("leaves out a charge that never took money", () => {
    assert.equal(paymentRow(charge({ paid: false, status: "failed" }), new Map()), null);
  });

  test("tells a partial refund from a full one", () => {
    assert.equal(
      paymentRow(charge({ amount_refunded: 400 }), new Map())?.status,
      PaymentStatus.PartiallyRefunded,
    );
    assert.equal(
      paymentRow(charge({ amount_refunded: 1000, refunded: true }), new Map())?.status,
      PaymentStatus.Refunded,
    );
  });

  test("finds the invoice through the payment intent or the charge", () => {
    const pdfs = invoicePdfsByPayment([
      invoice("https://pdf/a", [{ payment: { type: "payment_intent", payment_intent: "pi_1" } }]),
      invoice("https://pdf/b", [{ payment: { type: "charge", charge: { id: "ch_2" } } }]),
    ]);
    assert.equal(paymentRow(charge(), pdfs)?.invoicePdf, "https://pdf/a");
    assert.equal(
      paymentRow(charge({ id: "ch_2", payment_intent: null }), pdfs)?.invoicePdf,
      "https://pdf/b",
    );
  });

  test("skips an invoice with no PDF yet", () => {
    const pdfs = invoicePdfsByPayment([
      invoice(null, [{ payment: { type: "payment_intent", payment_intent: "pi_1" } }]),
    ]);
    assert.equal(paymentRow(charge(), pdfs)?.invoicePdf, null);
  });
});
