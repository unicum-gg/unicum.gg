"use client";

import {
  CaretDownIcon,
  CaretUpDownIcon,
  GearSixIcon,
  HeartIcon,
  PlusIcon,
  ShieldIcon,
  SignOutIcon,
  UserCircleIcon,
  UserIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { useSWRConfig } from "swr";
import type { NameStyle } from "@unicum.gg/shared";
import { REGION_LABEL } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { ClanTag } from "@/components/entity/clan-tag";
import { StyledText } from "@/components/entity/name-style";
import { LoginModal } from "@/components/login-modal";
import { SettingsDialog } from "@/components/account/settings-dialog";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ROUTES from "@/constants/routes";
import { useAccount } from "@/hooks/use-account";
import { useRouter } from "@/hooks/use-router";
import { useTranslation } from "@/hooks/use-translation";
import { authClient, signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { type DeviceAccount, useDeviceAccounts } from "./use-device-accounts";

/**
 * Where the account control sits: the discreet link in the top strip, or the
 * full-width row at the foot of the sidebar, which opens upwards.
 */
export enum AccountPlacement {
  Strip = "strip",
  Sidebar = "sidebar",
}

/** The sidebar row's box, shared with the logged-out and loading states so
 * the row keeps its height whatever the session says. */
export const SIDEBAR_ROW =
  "flex h-14 w-full min-w-0 items-center gap-3 px-4 text-sm transition-colors hover:bg-fd-secondary/20";

/**
 * The sidebar row while the account is on its way: the icon, the nickname and
 * the region drawn as placeholders in the places they will land, so the row
 * reads as loading rather than as an empty strip, and keeps its height.
 */
export function SidebarAccountSkeleton() {
  return (
    <div aria-hidden className={cn(SIDEBAR_ROW, "hover:bg-transparent")}>
      <Skeleton className="size-5 shrink-0 rounded-full bg-fd-muted-foreground/20" />
      <Skeleton className="h-3.5 w-28 rounded-sm bg-fd-muted-foreground/20" />
      <Skeleton className="ml-auto h-3 w-6 rounded-sm bg-fd-muted-foreground/20" />
    </div>
  );
}

/**
 * The menu as the sidebar opens it: the column itself unfolding upwards from
 * the account row, rather than a rounded card floating over the links. Flush on
 * the row, square, ruled on top like the row is, and its entries drawn as the
 * sidebar's own link rows (height, inset, icon size, the muted ink that lights
 * up under the pointer). Exactly the row's width, with a right rule of its own:
 * the row is laid out at the column's full 288px, border included (the column
 * clips it), so the menu's last pixel is the column's border and its rule
 * redraws that line where the menu covers it. Set on the
 * content and reaching the entries through it, so the strip's menu, which is a
 * card, keeps its look. Painted the tone the row takes while the menu is open
 * (`bg-fd-secondary/40` over the column), mixed opaque so the links behind it
 * do not show through: row and menu read as one surface.
 */
const SIDEBAR_MENU = cn(
  "w-(--radix-dropdown-menu-trigger-width) rounded-none border-t border-r border-fd-border bg-[color-mix(in_srgb,var(--color-fd-secondary)_40%,var(--color-fd-background))] p-0 py-1 shadow-none ring-0 data-open:zoom-in-100 data-closed:zoom-out-100",
  "[&_[role=menuitem]]:h-9 [&_[role=menuitem]]:gap-3 [&_[role=menuitem]]:rounded-none [&_[role=menuitem]]:px-4 [&_[role=menuitem]]:font-medium [&_[role=menuitem]]:text-fd-muted-foreground",
  "[&_[role=menuitem]:focus]:bg-fd-secondary/20! [&_[role=menuitem]:focus]:text-fd-foreground! [&_[role=menuitem]_svg]:size-[18px]!",
  "[&_[role=menuitem][data-inset]]:pl-[46px]",
  "[&_[data-slot=dropdown-menu-separator]]:mx-0 [&_[data-slot=dropdown-menu-separator]]:bg-fd-border",
  "[&_[data-slot=dropdown-menu-label]]:px-4 [&_[data-slot=dropdown-menu-label]]:pt-2",
);

type ActiveSession = {
  session: { token: string };
  user: { id: string; email: string; name: string };
};

/**
 * The signed-in half of the top bar: the nickname and clan tag as ONE trigger,
 * opening everything the account can do. They were two links and a settings
 * gear, which left no room for the account switcher and spent three targets of
 * a 36 pixel strip on things a reader opens rarely.
 *
 * Switching account, or signing out of the active one onto the next, happens
 * in place: the page keeps its scroll and its tab. Three things read the
 * session, so three things are told: the session itself (`refetchSession`),
 * every SWR entry (revalidated, keeping what they show until the new account's
 * answer replaces it, so nothing blanks), and the server components
 * (`router.refresh()`). Signing out of every account still reloads, where
 * keeping the page has nothing to gain.
 */
export function AccountMenu({
  active,
  refetchSession,
  placement = AccountPlacement.Strip,
}: {
  active: ActiveSession;
  refetchSession: () => Promise<unknown>;
  placement?: AccountPlacement;
}) {
  const inSidebar = placement === AccountPlacement.Sidebar;
  const { t } = useTranslation("components/account/account-menu");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const accounts = useDeviceAccounts(active);
  // The settings dialog below already preloads this at idle on every page, so
  // reading it here costs no request of its own. The supporter entry waits for
  // the answer rather than flashing at a supporter while it is on its way.
  const { data: account } = useAccount();
  const offerSupport = account?.loggedIn === true && !account.supporter;
  const wg = wgIdentityFromEmail(active.user.email);
  const current = accounts?.find((a) => a.userId === active.user.id);
  const others = accounts?.filter((a) => a.userId !== active.user.id) ?? [];
  const clan = current?.clan ?? null;
  // The reader's own name in the style they picked, as the rest of the site
  // draws it: only while their support runs, which is when it is shown to
  // anybody else. Read from the account entry rather than the public
  // supporters list, so an anonymous supporter sees it too, and a style saved
  // in the settings lands here at once (the dialog writes that entry).
  const style = account?.supporter ? (account.nameStyle ?? null) : null;

  const router = useRouter();
  const { mutate } = useSWRConfig();

  const settle = () =>
    Promise.all([refetchSession(), mutate(() => true)]).then(() =>
      router.refresh(),
    );
  const switchTo = (account: DeviceAccount) =>
    authClient.multiSession
      .setActive({ sessionToken: account.sessionToken })
      .then(settle);
  // Signing out of the active account alone hands the session to the next one
  // still signed in (the plugin picks it), or signs out entirely if none is.
  const logOut = () =>
    authClient.multiSession
      .revoke({ sessionToken: active.session.token })
      .then(settle);
  const logOutAll = () =>
    signOut({ fetchOptions: { onSuccess: () => window.location.reload() } });

  // Nickname and clan tag arrive together: the name alone first, with the tag
  // popping in beside it a moment later, read as the bar glitching.
  if (!accounts) {
    return inSidebar ? (
      <SidebarAccountSkeleton />
    ) : (
      <span className="shrink-0 text-fd-muted-foreground">—</span>
    );
  }

  return (
    <>
      <DropdownMenu>
        {/* The nickname is the one thing here with no bound: a player names
            themselves, and the strip is as narrow on a phone as on a desktop,
            so it truncates first rather than pushing the tag off the edge. */}
        {inSidebar ? (
          <DropdownMenuTrigger
            className={cn(
              SIDEBAR_ROW,
              "group cursor-pointer text-left focus-visible:outline-none aria-expanded:bg-fd-secondary/40",
            )}
          >
            <UserCircleIcon
              className="size-5 shrink-0 text-fd-muted-foreground"
              aria-hidden
            />
            <AccountName nickname={active.user.name} clan={clan} style={style} />
            {wg && (
              <span className="ml-auto shrink-0 text-xs text-fd-muted-foreground">
                {REGION_LABEL[wg.region]}
              </span>
            )}
            <CaretUpDownIcon
              className={cn(
                "size-4 shrink-0 text-fd-muted-foreground transition-colors group-hover:text-fd-foreground",
                !wg && "ml-auto",
              )}
              aria-hidden
            />
          </DropdownMenuTrigger>
        ) : (
          <DropdownMenuTrigger className="group flex min-w-0 cursor-pointer items-baseline gap-1 text-fd-foreground focus-visible:outline-none">
            <StyledText
              text={active.user.name}
              style={style}
              className="truncate font-medium tabular-nums"
            />
            {clan && (
              <span className="shrink-0 tabular-nums">
                <ClanTag tag={clan.tag} color={clan.color} />
              </span>
            )}
            <CaretDownIcon
              className="size-3 shrink-0 self-center text-fd-muted-foreground transition-[color,rotate] group-hover:text-fd-foreground group-aria-expanded:rotate-180 group-aria-expanded:text-fd-foreground"
              weight="bold"
              aria-hidden
            />
          </DropdownMenuTrigger>
        )}
        <DropdownMenuContent
          side={inSidebar ? "top" : undefined}
          align={inSidebar ? "start" : "end"}
          sideOffset={inSidebar ? 0 : undefined}
          className={cn(
            "min-w-56 [&_[role=menuitem]]:cursor-pointer",
            inSidebar && SIDEBAR_MENU,
          )}
        >
          {/* The sidebar row right under the menu already names the account,
              so only the strip's menu, opening away from its trigger, says it
              again. */}
          {!inSidebar && (
            <>
              <AccountLabel
                nickname={active.user.name}
                clan={clan}
                style={style}
                region={wg?.region ?? null}
              />
              <DropdownMenuSeparator />
            </>
          )}
          {wg && (
            <DropdownMenuItem asChild>
              <Link href={ROUTES.PLAYER(wg.region, active.user.name)}>
                <UserIcon weight="bold" />
                {t("profile")}
              </Link>
            </DropdownMenuItem>
          )}
          {wg && clan && (
            <DropdownMenuItem asChild>
              <Link href={ROUTES.CLAN(wg.region, clan.tag)}>
                <ShieldIcon weight="bold" />
                {t("clan")}
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
            <GearSixIcon weight="bold" />
            {t("settings")}
          </DropdownMenuItem>
          {offerSupport && (
            <DropdownMenuItem asChild>
              <Link href={ROUTES.SUPPORT}>
                <HeartIcon weight="fill" className="text-brand" />
                {t("support")}
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {others.length > 0 && (
            <>
              <DropdownMenuLabel>{t("switch-account")}</DropdownMenuLabel>
              {others.map((account) => (
                <DropdownMenuItem
                  key={account.userId}
                  onSelect={() => void switchTo(account)}
                  className="justify-between gap-4"
                >
                  <AccountName nickname={account.nickname} clan={account.clan} />
                  {account.region && (
                    <span className="text-xs text-muted-foreground">
                      {REGION_LABEL[account.region]}
                    </span>
                  )}
                </DropdownMenuItem>
              ))}
            </>
          )}
          <DropdownMenuItem onSelect={() => setAddOpen(true)}>
            <PlusIcon weight="bold" />
            {t("add-account")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void logOut()}>
            <SignOutIcon weight="bold" />
            {t("log-out")}
          </DropdownMenuItem>
          {others.length > 0 && (
            <DropdownMenuItem onSelect={() => void logOutAll()} inset>
              {t("log-out-all")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        // The strip's menu is mounted at every width, so it alone answers a
        // `#settings` address: two claimants would open two dialogs.
        claimHash={!inSidebar}
      />
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        {addOpen && <LoginModal />}
      </Dialog>
    </>
  );
}

function AccountName({
  nickname,
  clan,
  style = null,
}: {
  nickname: string;
  clan: DeviceAccount["clan"];
  /** The style the name is drawn in, the active account's alone. */
  style?: NameStyle | null;
}) {
  return (
    <span className="flex min-w-0 items-baseline gap-1">
      <StyledText
        text={nickname}
        style={style}
        className="truncate font-medium tabular-nums"
      />
      {clan && (
        <span className="shrink-0 tabular-nums">
          <ClanTag tag={clan.tag} color={clan.color} />
        </span>
      )}
    </span>
  );
}

function AccountLabel({
  nickname,
  clan,
  region,
  style,
}: {
  nickname: string;
  clan: DeviceAccount["clan"];
  region: DeviceAccount["region"];
  style: NameStyle | null;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-1.5 py-1 text-sm">
      <AccountName nickname={nickname} clan={clan} style={style} />
      {region && (
        <span className="text-xs text-muted-foreground">
          {REGION_LABEL[region]}
        </span>
      )}
    </div>
  );
}
