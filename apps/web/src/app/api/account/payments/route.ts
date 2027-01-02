import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@unicum.gg/core/auth";
import { listSupportPayments, stripeConfigured } from "@unicum.gg/core/stripe";

// Per-session state, read live from Stripe; not cacheable.
export const dynamic = "force-dynamic";

/**
 * The signed-in account's payments, newest first, with a receipt link on each
 * and an invoice PDF where one exists: what the settings' billing section
 * lists.
 *
 * Internal like `/api/account/me` beside it. The customer is taken from the
 * session and nothing else, so no parameter can name somebody else's payments.
 * An empty list when the site takes no money, and a 502 when Stripe does not
 * answer, so the section can say so rather than claiming nothing was paid.
 */
export async function GET(): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  }
  const noStore = { "cache-control": "private, no-store" };
  if (!stripeConfigured) {
    return NextResponse.json({ payments: [] }, { headers: noStore });
  }
  try {
    const payments = await listSupportPayments(session.user.id);
    return NextResponse.json({ payments }, { headers: noStore });
  } catch (err) {
    console.error("[account/payments] Stripe read failed:", err);
    return NextResponse.json({ error: "stripe_unavailable" }, { status: 502, headers: noStore });
  }
}
