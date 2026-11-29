"use client";

import { HandHeartIcon } from "@phosphor-icons/react/dist/ssr";
import useSWR from "swr";
import Link from "@/components/link";
import ROUTES from "@/constants/routes";
import { useAccount } from "@/hooks/use-account";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import { isRecentlyUpdated, useToday } from "./updates";

/**
 * "Support us", pinned at the foot of the sidebar above the account, with how
 * far the community has funded the site.
 *
 * Its own row rather than an entry of the project group, where it sat between
 * the coverage page and the status page and read as one more link about the
 * project: it is the one link here that keeps the site running, so it stays in
 * view whatever the list is scrolled to.
 *
 * Gone for a supporter, who has already answered it. The account is the same
 * SWR entry the account menu reads, so this costs no request of its own, and
 * the row shows while it is on its way rather than flashing out of a page that
 * mostly belongs to people who are not supporters.
 */
export function SidebarSupportRow() {
  const { t } = useTranslation("components/top-bar");
  const { t: tFunding } = useTranslation(
    "components/support/mini-funding-bar",
  );
  const { t: tSidebar } = useTranslation("components/sidebar");
  const { data: account } = useAccount();
  // Same key as the top strip's bar, so the two share one fetch.
  const { data } = useSWR("support-funding", () => unicum.support.funding(), {
    revalidateOnFocus: false,
    dedupingInterval: 60_000,
  });
  const today = useToday();
  if (account?.loggedIn && account.supporter) return null;
  const pct = data?.pct ?? 0;

  return (
    <Link
      href={ROUTES.SUPPORT}
      prefetch="intent"
      className="group/support flex shrink-0 items-center gap-3 border-t border-fd-border px-4 py-3 transition-colors hover:bg-fd-secondary/20"
    >
      <HandHeartIcon
        weight="fill"
        className="size-5 shrink-0 text-brand transition-[translate] duration-200 motion-safe:group-hover/support:translate-x-0.5"
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-fd-foreground">
            {t("support")}
          </span>
          {today !== null && isRecentlyUpdated("support", today) && (
            <span className="ml-auto shrink-0 rounded-sm bg-brand/15 px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wide text-brand uppercase">
              {tSidebar("new")}
            </span>
          )}
        </span>
        <span className="mt-1.5 flex items-center gap-2">
          <span className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-fd-border/70">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-brand"
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className="shrink-0 text-xs font-medium tabular-nums text-brand-strong">
            {tFunding("funded", { pct })}
          </span>
        </span>
      </span>
    </Link>
  );
}
