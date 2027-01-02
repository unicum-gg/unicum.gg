import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@unicum.gg/core/auth";
import { listAccountConnections } from "@unicum.gg/core/auth/connections";
import { discordLinkEnabled } from "@unicum.gg/core/discord";
import { wargamingAccountOf } from "@unicum.gg/core/game-link";
import {
  getContributedCents,
  getSubscription,
  getSupportProfile,
  isActiveStatus,
  isSupporter,
  setAnonymous,
} from "@unicum.gg/core/subscription";
import { stripeConfigured } from "@unicum.gg/core/stripe";
import {
  isLoadoutHidden,
  setLoadoutHidden,
} from "@unicum.gg/core/tanks/loadouts";
import { isTwitchEnabled } from "@unicum.gg/core/twitch";
import {
  isBattlesHidden,
  setBattlesHidden,
} from "@unicum.gg/core/battles/privacy";
import { isRegion } from "@unicum.gg/wargaming";
import { parseNameStyle } from "@unicum.gg/shared";
import { revalidatePlayerProfile } from "@/services/players/revalidate";
import { getSpokenLanguages } from "@unicum.gg/core/languages/spoken";
import { erasureReasonOf } from "@unicum.gg/core/erasure/erase";
import { ErasureReason } from "@unicum.gg/shared";
import { parseWargamingAccount } from "@/services/account/profile-removal";

// Per-session account state; not cacheable.
export const dynamic = "force-dynamic";

/**
 * What the settings dialog reads: which accounts this session has connected,
 * which ones can be connected at all, and the settings that belong to the
 * account rather than to the browser.
 *
 * Internal rather than part of the public API, like `/api/support/me` beside
 * it: every field is about one session, so there is nothing here an external
 * caller could ask for, and the SDK is generated from the documented endpoints.
 *
 * The `*Available` flags answer a question the connections cannot: a provider
 * whose credentials are not configured has no OAuth to start, so the page must
 * leave its row out rather than offer a button that redirects into an error.
 * Twitch and Discord are each independently optional in `env`.
 *
 * `supporter` rides along for the same reason `/api/game/me` carries it: the
 * loadout switch is a supporter's, and a switch offered to somebody who may
 * not use it, or one whose position is guessed, is worse than none. The battle
 * list switch beside it is everybody's.
 */
export async function GET(): Promise<Response> {
  const available = {
    twitchAvailable: isTwitchEnabled(),
    discordAvailable: discordLinkEnabled(),
  };
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({
      loggedIn: false,
      ...available,
      wargaming: null,
      twitch: null,
      discord: null,
      supporter: false,
      loadoutsHidden: false,
      battlesHidden: false,
      anonymous: false,
      nameStyle: null,
      spokenLanguages: [],
      profileRemoved: false,
      billing: null,
    });
  }
  // The privacy flags hang off the Wargaming account, so they wait for it, but
  // beside each other and beside the rest rather than one after the next: the
  // settings dialog opens on this answer, every section of it included.
  const wargamingRead = wargamingAccountOf(session.user.id);
  const userId = session.user.id;
  const [
    connections,
    sub,
    profile,
    contributedCents,
    loadoutsHidden,
    battlesHidden,
    spokenLanguages,
    profileRemoved,
  ] = await Promise.all([
    listAccountConnections(userId),
    getSubscription(userId),
    getSupportProfile(userId),
    stripeConfigured ? getContributedCents(userId) : 0,
    wargamingRead.then((w) => (w ? isLoadoutHidden(w) : false)),
    wargamingRead.then((w) => (w ? isBattlesHidden(w) : false)),
    getSpokenLanguages(userId),
    // Whether the player took their profile off the site, which the privacy
    // section offers to undo. A deletion Wargaming asked for is not theirs to
    // undo and is not reported as one.
    wargamingRead.then(async (w) => {
      const account = parseWargamingAccount(w);
      if (!account) return false;
      return (await erasureReasonOf(account.region, account.accountId)) === ErasureReason.Objection;
    }),
  ]);
  const supporter = sub ? isActiveStatus(sub.status) : false;
  return NextResponse.json({
    loggedIn: true,
    ...available,
    ...connections,
    supporter,
    loadoutsHidden,
    battlesHidden,
    anonymous: profile?.anonymous ?? false,
    // How their nickname is drawn, kept whether or not the pledge runs: the
    // settings open on it, and the public read is what checks the pledge.
    nameStyle: parseNameStyle({
      font: profile?.nameFont,
      effect: profile?.nameEffect,
      color: profile?.nameColor,
      color2: profile?.nameColor2,
    }),
    // What the player stored, whatever their pledge: the settings show it
    // either way, and the site only honours it while the pledge runs.
    spokenLanguages,
    profileRemoved,
    // Null when the site takes no money at all, so the dialog has no billing
    // section to draw rather than one promising a portal that cannot open.
    // `pledge` is the live monthly support, kept while it runs out its period
    // after a cancellation so the dialog can say when it ends.
    billing: stripeConfigured
      ? {
          contributedCents,
          // Anybody who ever paid, pledge or not: the portal opens on their
          // Stripe customer and hands back their receipts and invoices.
          hasBillingPortal: !!(sub?.stripeCustomerId || profile?.stripeCustomerId),
          pledge:
            sub && (supporter || sub.cancelAtPeriodEnd)
              ? {
                  amountCents: sub.amountCents,
                  currency: sub.currency,
                  status: sub.status,
                  currentPeriodEnd: sub.currentPeriodEnd,
                  cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
                }
              : null,
        }
      : null,
  });
}

/**
 * Change one of this account's privacy switches: `loadoutsHidden`,
 * `battlesHidden`, `anonymous`, or several in one body.
 *
 * The same switches as `PATCH /api/game/me`, from the other side: that one is
 * drawn by the mod's own settings window and acts for a game client's secret,
 * this one is drawn by the settings dialog and acts for a signed-in session.
 * Both end at the same setters, so the two can never disagree on what the
 * player asked for, and the gates are repeated rather than shared because each
 * side resolves its account differently.
 *
 * Hiding the loadouts is a supporter's switch. Distinct from unticking "share
 * my loadouts" in the mod, which stops the uploads and deletes what was sent:
 * this one keeps contributing to the population figures and only takes the
 * panel off the player's own page.
 *
 * Hiding the battles is everybody's: it is asked for by players whose team
 * practice would otherwise be readable by whoever they face next, and charging
 * for it would put a price on keeping that quiet. The battles keep arriving;
 * only the profile's Battles tab answers its owner alone.
 *
 * Appearing anonymously on the supporters board is everybody's too, for the
 * reason `/api/support/anonymous` gives: a one-off donor is on that board and
 * has the same say over their name. It needs no Wargaming account, since it
 * hangs off the login.
 */
export async function PATCH(req: Request): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as {
    loadoutsHidden?: unknown;
    battlesHidden?: unknown;
    anonymous?: unknown;
  } | null;
  const loadoutsHidden = body?.loadoutsHidden;
  const battlesHidden = body?.battlesHidden;
  const anonymous = body?.anonymous;
  const flags = [loadoutsHidden, battlesHidden, anonymous];
  const valid =
    flags.every((f) => f === undefined || typeof f === "boolean") &&
    flags.some((f) => f !== undefined);
  if (!valid) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (typeof anonymous === "boolean") {
    await setAnonymous(session.user.id, anonymous);
  }
  if (loadoutsHidden === undefined && battlesHidden === undefined) {
    return NextResponse.json({ anonymous });
  }
  const [supporter, wargaming] = await Promise.all([
    loadoutsHidden === undefined ? true : isSupporter(session.user.id),
    wargamingAccountOf(session.user.id),
  ]);
  if (!supporter) {
    return NextResponse.json({ error: "not_a_supporter" }, { status: 403 });
  }
  if (!wargaming) {
    // Nothing to hide: both switches are keyed by the Wargaming account, and
    // this session has none bound to it.
    return NextResponse.json(
      { error: "no_wargaming_account" },
      { status: 409 },
    );
  }
  if (typeof loadoutsHidden === "boolean") {
    await setLoadoutHidden(wargaming, session.user.id, loadoutsHidden);
  }
  if (typeof battlesHidden === "boolean") {
    await setBattlesHidden(wargaming, session.user.id, battlesHidden);
    // The account key is `<region>-<account id>`, and the session's user
    // carries the nickname the Wargaming sign-in gave it, which is the
    // profile's. Dropped now rather than when the day-long cache runs out.
    const region = wargaming.split("-")[0];
    if (isRegion(region)) revalidatePlayerProfile(region, session.user.name);
  }
  return NextResponse.json({
    loadoutsHidden: await isLoadoutHidden(wargaming),
    battlesHidden: await isBattlesHidden(wargaming),
  });
}
