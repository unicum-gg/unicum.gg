import type Stripe from "stripe";
import { eq } from "drizzle-orm";
import {
  APP_IDENTITY,
  NotificationKind,
  NotificationSubject,
  env,
  subscription,
  user,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import { postChannelMessage } from "@unicum.gg/core/discord";
import { REJECTED_COLOR, sendAuthorNotice } from "@unicum.gg/core/community/author-notice";
import { raiseNotifications } from "@unicum.gg/core/notifications";

/**
 * A monthly pledge whose renewal was declined.
 *
 * The status change itself already arrives as `customer.subscription.updated`
 * (to `past_due`) and is mirrored like any other, and `past_due` still counts
 * as a supporter while Stripe retries (`SUPPORTER_STATUSES`). What nothing did
 * was tell anyone: the supporter's login email is synthetic, so Stripe's own
 * mail reaches them only if checkout happened to collect a real address, and
 * the commonest cause, an expired card, is one the supporter fixes in a minute
 * once they know. So this tells them where they will see it (the bell, and a
 * Discord DM when they linked it), and tells us in `#alerts`.
 *
 * Only on the FIRST attempt of an invoice: Stripe sends this event again on
 * every retry, and four notices about one card is nagging rather than help.
 * Best-effort throughout, like every notice: it must never fail the webhook,
 * which Stripe would then redeliver.
 */
export async function recordPaymentFailure(invoice: Stripe.Invoice): Promise<void> {
  if (invoice.attempt_count !== 1) return;
  const subscriptionId = subscriptionIdOf(invoice);
  if (!subscriptionId) return; // a one-off payment has no invoice to retry

  const [row] = await db
    .select({ userId: subscription.userId, name: user.name })
    .from(subscription)
    .innerJoin(user, eq(user.id, subscription.userId))
    .where(eq(subscription.stripeSubscriptionId, subscriptionId))
    .limit(1);
  if (!row) return; // not one of ours

  const supportUrl = `${APP_IDENTITY.URL}/support`;
  await raiseNotifications([
    {
      userId: row.userId,
      kind: NotificationKind.PaymentFailed,
      payload: {
        subject: NotificationSubject.Support,
        path: "/support",
        name: null,
        excerpt: "",
      },
    },
  ]);
  await sendAuthorNotice({
    userId: row.userId,
    scope: "payment-failed",
    embed: {
      title: "Your support payment did not go through",
      url: supportUrl,
      color: REJECTED_COLOR,
      description: [
        `The renewal of your monthly support for ${APP_IDENTITY.NAME} was declined, often just because a card expired.`,
        "Stripe will try again over the coming days and you keep your supporter perks meanwhile.",
        `Update your card from the [support page](${supportUrl}) to keep your pledge going. Thank you for backing the site.`,
      ].join("\n\n"),
    },
  });

  const channel = env.DISCORD_ALERTS_CHANNEL_ID;
  if (channel) {
    const amount = ((invoice.amount_due ?? 0) / 100).toFixed(2);
    const retry = invoice.next_payment_attempt
      ? `, next retry <t:${invoice.next_payment_attempt}:R>`
      : ", no retry scheduled";
    await postChannelMessage(
      channel,
      `💳 A monthly pledge renewal was declined: **${row.name}**, ${amount} ${invoice.currency.toUpperCase()}${retry}. They have been told.`,
    ).catch((err) => console.error("[payment-failed] alert not posted:", err));
  }
}

/**
 * The subscription an invoice bills. The current API moved it under
 * `parent.subscription_details`; older payloads carried it at the top level,
 * so both are read rather than tying this to one API version.
 */
function subscriptionIdOf(invoice: Stripe.Invoice): string | null {
  const nested = invoice.parent?.subscription_details?.subscription;
  const legacy = (invoice as unknown as { subscription?: string | { id: string } | null })
    .subscription;
  const ref = nested ?? legacy ?? null;
  if (!ref) return null;
  return typeof ref === "string" ? ref : ref.id;
}
