/**
 * The Stripe customers the billing portal may open on, best first.
 *
 * A monthly pledge's customer comes first, since that is what the portal is
 * mostly for: updating a card, cancelling. The support profile's customer is
 * the fallback, and it is the only one a reader who gave once or bought a chat
 * pack has: they never open a subscription, yet every payment they made went
 * through that customer, so it is where their receipts and invoices live.
 * Without it the portal answered them "no subscription" and they had no way
 * back to a receipt.
 *
 * Both are usually the same customer (checkout reuses the profile's), so the
 * list is deduplicated, and a missing id is simply left out.
 */
export function portalCustomerCandidates(
  subscriptionCustomerId: string | null | undefined,
  profileCustomerId: string | null | undefined,
): string[] {
  const ids: string[] = [];
  for (const id of [subscriptionCustomerId, profileCustomerId]) {
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}
