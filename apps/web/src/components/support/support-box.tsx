"use client";

import { DiscordLogoIcon, PaintBrushIcon } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SupportMode } from "@unicum.gg/shared";
import { ConnectionsDialog } from "@/components/account/connections-dialog";
import { ChatPackTrigger } from "@/components/chat/pack-trigger";
import { LoginButton } from "@/components/login-button";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { useMoney } from "@/hooks/use-money";
import { useRouter } from "@/hooks/use-router";
import { useTranslation } from "@/hooks/use-translation";
import { useSession } from "@/lib/auth-client";
import { track } from "@/services/analytics";
import { CHECKOUT_CURRENCY, trackCheckoutReturn } from "@/services/analytics/checkout";
import { AnalyticsEvent } from "@/services/analytics/events";
import { ClanSupportSwitch, type SupportBoxClan } from "./clan-switch";
import { PaymentFailedNotice } from "./payment-failed-notice";
import { PaymentMarks } from "./payment-marks";
import { SupportForm } from "./support-form";

type MeStatus = {
  enabled: boolean;
  isSupporter: boolean;
  /** A declined renewal Stripe is retrying. Optional: absent from a response
   * served before the field existed. */
  paymentFailed?: boolean;
  /** Somebody who paid before, pledge or not, whose receipts the billing
   * portal can show. Optional for the same reason. */
  hasBillingPortal?: boolean;
  anonymous: boolean;
  contributedCents: number;
  discordRoleEnabled: boolean;
  discordLinked: boolean;
  currentClan: SupportBoxClan | null;
  supportClan: SupportBoxClan | null;
};

const UNKNOWN: MeStatus = {
  enabled: true,
  isSupporter: false,
  anonymous: false,
  contributedCents: 0,
  discordRoleEnabled: false,
  discordLinked: false,
  currentClan: null,
  supportClan: null,
};

async function postJson(
  url: string,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(data.error ?? res.status));
  return data;
}

/**
 * The interactive support widget: reads the WG session + the user's support
 * status, then shows the right state (log in / pay-what-you-want checkout /
 * manage + anonymity toggle). Everything money-related is a plain action POST,
 * so this stays a small client island inside the server-rendered page.
 *
 * An active supporter is offered the one-off form but not the monthly one: a
 * second subscription is something only the billing portal should change (the
 * endpoint refuses it too), while giving extra on top is exactly what a single
 * payment is for. The anonymity switch follows what somebody has GIVEN rather
 * than whether they are subscribed, since that is what the board ranks.
 */
export function SupportBox() {
  const { t } = useTranslation("components/support/support-box");
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const money = useMoney();
  const [status, setStatus] = useState<MeStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [connectionsOpen, setConnectionsOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/support/me")
      .then((r) => r.json())
      .then((d: MeStatus) => alive && setStatus(d))
      .catch(() => alive && setStatus(UNKNOWN));
    return () => {
      alive = false;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("status");
    trackCheckoutReturn(params);
    if (s === "success")
      toast.success(
        params.get("support") === SupportMode.OneOff
          ? t("thank-you-for-your-donation")
          : t("thank-you-for-supporting", { NAME: APP.NAME }),
      );
    if (s === "canceled") toast(t("checkout-canceled"));
    const claim = params.get("claim");
    if (claim === "ok") toast.success(t("supporter-role-added-on-discord"));
    if (claim === "not_supporter")
      toast.error(t("only-active-supporters-can-claim-the-discord"));
    if (claim === "error")
      toast.error(t("could-not-add-the-discord-role-please-try-ag"));
    if (s || claim) window.history.replaceState({}, "", ROUTES.SUPPORT);
    // Once, on arrival: the effect reads the query string the checkout came
    // back with and then strips it, so re-running it on a new `t` would be a
    // second toast about a redirect that already happened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function checkout(mode: SupportMode, amountCents: number) {
    setBusy(true);
    try {
      const { url } = await postJson("/api/stripe/checkout", {
        amountCents,
        mode,
      });
      if (typeof url === "string") {
        track(AnalyticsEvent.BeginCheckout, {
          mode,
          value: amountCents / 100,
          currency: CHECKOUT_CURRENCY,
        });
        window.location.href = url;
      }
    } catch (err) {
      // The endpoint refuses a second monthly pledge, which a reader can reach
      // honestly: right after a successful checkout the webhook may not have
      // landed yet, so this box still shows them the monthly form.
      toast.error(
        err instanceof Error && err.message === "already_subscribed"
          ? t("you-already-have-a-monthly-pledge")
          : t("could-not-start-checkout-please-try-again"),
      );
    } finally {
      setBusy(false);
    }
  }

  async function manage() {
    setBusy(true);
    try {
      const { url } = await postJson("/api/stripe/portal");
      if (typeof url === "string") window.location.href = url;
    } catch {
      toast.error(t("could-not-open-the-billing-portal"));
    } finally {
      setBusy(false);
    }
  }

  async function toggleAnonymous(next: boolean) {
    setStatus((s) => (s ? { ...s, anonymous: next } : s));
    try {
      await postJson("/api/support/anonymous", { anonymous: next });
      // The board is server-rendered in the parent page, so re-render the
      // server tree to reflect the new name (real vs "Anonymous").
      router.refresh();
    } catch {
      setStatus((s) => (s ? { ...s, anonymous: !next } : s));
      toast.error(t("could-not-update-your-preference"));
    }
  }

  // One quiet line rather than a section: the pack is the assistant's, and
  // this box is about supporting the site, but it was otherwise only buyable
  // from inside the chat, which nobody reading this page knew.
  const packLine = (
    <p className="text-center text-xs text-fd-muted-foreground">
      {t("pack-prompt")}{" "}
      <ChatPackTrigger callbackURL={ROUTES.SUPPORT}>
        <button type="button" className="font-medium text-brand hover:underline">
          {t("pack-cta")}
        </button>
      </ChatPackTrigger>
    </p>
  );

  if (isPending || (session?.user && !status)) {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    );
  }

  if (status && !status.enabled) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        {t("support-subscriptions-are-coming-soon")}
      </p>
    );
  }

  if (!session?.user) {
    return (
      <div className="flex flex-col items-center gap-3">
        <p className="text-center text-sm text-muted-foreground">
          {t("log-in-with-wargaming-to", { NAME: APP.NAME })}
        </p>
        <LoginButton callbackURL={ROUTES.SUPPORT}>
          <Button>{t("log-in-with-wargaming")}</Button>
        </LoginButton>
        {/* Shown before signing in as much as after it. Someone weighing
            whether to bother is looking at a Wargaming login button, not at a
            payment form, and "will I be able to pay the way I usually do" is a
            question they have to answer before they click, not after. */}
        <PaymentMarks />
        {packLine}
      </div>
    );
  }

  const me = status ?? UNKNOWN;
  const contributed = me.contributedCents > 0;
  const anonymitySwitch = contributed ? (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{t("show-me-anonymously-on-the")}</span>
      <Switch checked={me.anonymous} onCheckedChange={toggleAnonymous} />
    </div>
  ) : null;
  // Absent from a response served before the field existed, hence `??`.
  const clanSwitch = me.currentClan ? (
    <ClanSupportSwitch
      currentClan={me.currentClan}
      supportClan={me.supportClan ?? null}
      onChange={(clan) =>
        setStatus((s) => (s ? { ...s, supportClan: clan } : s))
      }
    />
  ) : null;

  // The style itself is set in the account settings, where the other things
  // a supporter can choose live; this only says it exists and opens it there.
  const namePicker = (
    <div className="flex items-center justify-between gap-3 border-t border-fd-border pt-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-semibold">{t("name-style-title")}</span>
        <span className="text-xs text-fd-muted-foreground">
          {t("name-style-hint", { NAME: APP.NAME })}
        </span>
      </div>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          window.location.hash = "#settings/profile";
        }}
      >
        <PaintBrushIcon className="size-4" />
        {t("name-style-open")}
      </Button>
    </div>
  );

  if (me.isSupporter) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-center text-sm">
          {t("you-are-a-supporter-thank", { NAME: APP.NAME })}
        </p>
        {me.paymentFailed && <PaymentFailedNotice busy={busy} onUpdate={manage} />}
        {anonymitySwitch}
        {clanSwitch}
        {namePicker}
        {me.discordRoleEnabled && (
          <div className="flex flex-col gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                window.location.href = "/api/connect/discord";
              }}
            >
              <DiscordLogoIcon className="size-4" />
              {me.discordLinked
                ? t("re-sync-discord-role")
                : t("claim-your-supporter-role-on-discord")}
            </Button>
            {/* Claiming the role is offered here, so this is where somebody
                looks to undo it. */}
            {me.discordLinked && (
              <>
                <button
                  type="button"
                  onClick={() => setConnectionsOpen(true)}
                  className="cursor-pointer text-center text-xs text-fd-muted-foreground hover:text-fd-foreground hover:underline"
                >
                  {t("manage-connected-accounts")}
                </button>
                {/* Connecting from here leaves the site, so this mount reads
                    the flag the round trip comes back with. It is the only
                    connections dialog on this page, so nothing double-opens. */}
                <ConnectionsDialog
                  open={connectionsOpen}
                  onOpenChange={setConnectionsOpen}
                  reopenOnReturn
                />
              </>
            )}
          </div>
        )}
        <Button variant="secondary" onClick={manage} disabled={busy}>
          {busy ? <Spinner /> : t("manage-subscription")}
        </Button>
        <div className="flex flex-col gap-4 border-t border-fd-border pt-4">
          <p className="text-center text-sm font-semibold">
            {t("give-extra-one-time")}
          </p>
          <SupportForm
            modes={[SupportMode.OneOff]}
            busy={busy}
            onCheckout={checkout}
          />
          {packLine}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SupportForm
        modes={[SupportMode.Monthly, SupportMode.OneOff]}
        busy={busy}
        onCheckout={checkout}
      />
      {packLine}
      {/* Offered before anything has been given too: someone deciding whether
          to give should see that it can be counted for their clan. */}
      {clanSwitch && (
        <div className="border-t border-fd-border pt-4">{clanSwitch}</div>
      )}
      {contributed && (
        <div className="flex flex-col gap-4 border-t border-fd-border pt-4">
          <p className="text-center text-sm text-fd-muted-foreground">
            {t("you-have-given-so-far", {
              amount: money.format(me.contributedCents / 100),
            })}
          </p>
          {anonymitySwitch}
        </div>
      )}
      {/* A one-off donor or a pack buyer holds no pledge to manage, but the
          portal is still where their receipts and invoices are. */}
      {me.hasBillingPortal && (
        <Button variant="secondary" onClick={manage} disabled={busy}>
          {busy ? <Spinner /> : t("receipts-and-invoices")}
        </Button>
      )}
      {namePicker}
    </div>
  );
}
