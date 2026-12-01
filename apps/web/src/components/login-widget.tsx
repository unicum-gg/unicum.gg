"use client";

import { SignInIcon } from "@phosphor-icons/react";
import {
  AccountMenu,
  AccountPlacement,
  SIDEBAR_ROW,
  SidebarAccountSkeleton,
} from "@/components/account/account-menu";
import { LoginButton } from "@/components/login-button";
import { useHydrated } from "@/hooks/use-hydrated";
import { useTranslation } from "@/hooks/use-translation";
import { useSession } from "@/lib/auth-client";

/**
 * The Wargaming.net ID login, in the top strip or at the foot of the sidebar
 * (`placement`). In the strip it is styled after WG's own discreet top-right
 * link. Logged out: a "Log in" link that opens the region picker, which is
 * where the WG OpenID redirect is started from. Logged in: the account menu
 * (profile, clan, settings, the other accounts signed in on this browser, and
 * signing out).
 */
export function LoginWidget({
  placement = AccountPlacement.Strip,
}: {
  placement?: AccountPlacement;
}) {
  const { t } = useTranslation("components/login-widget");
  const { data: session, isPending, refetch } = useSession();
  const inSidebar = placement === AccountPlacement.Sidebar;
  // The session store can already hold an answer on the client's first render
  // (another widget asked for it), which the server never has: wait for
  // hydration so both render the placeholder first.
  const hydrated = useHydrated();

  if (!hydrated || isPending) {
    return inSidebar ? (
      <SidebarAccountSkeleton />
    ) : (
      <span className="shrink-0 text-fd-muted-foreground">—</span>
    );
  }

  if (session?.user) {
    return (
      <AccountMenu
        active={session}
        refetchSession={refetch}
        placement={placement}
      />
    );
  }

  if (inSidebar) {
    return (
      <LoginButton>
        <button
          type="button"
          className={`${SIDEBAR_ROW} cursor-pointer font-medium`}
        >
          <SignInIcon className="size-5 shrink-0 text-brand" aria-hidden />
          {t("login")}
        </button>
      </LoginButton>
    );
  }

  return (
    <LoginButton>
      <button
        type="button"
        className="shrink-0 cursor-pointer font-medium text-fd-foreground transition-colors hover:text-brand"
      >
        {t("login")}
      </button>
    </LoginButton>
  );
}
