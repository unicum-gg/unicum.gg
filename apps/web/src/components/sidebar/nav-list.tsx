"use client";

import { type MouseEvent, useState } from "react";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import { usePathname } from "@/hooks/use-pathname";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { activeLinkHref } from "./active";
import { type SidebarLink, useSidebarGroups } from "./groups";
import { SidebarLinkItem } from "./link-item";
import { isRecentlyUpdated, useToday } from "./updates";
import { useActiveIndicator } from "./use-active-indicator";
import { useCollapsedGroups } from "./use-collapsed-groups";

/**
 * The groups and their links, shared by the desktop column and the mobile
 * drawer.
 *
 * It leads with the featured entries, the parts of the site worth coming for,
 * then the index, each group under a quiet title that folds it. Square like
 * the page, but with no horizontal rule reaching the column's border: the
 * page's own rules sit at heights of their own on every page, so any rule here
 * landed a few pixels off one of them. Groups are told apart by their titles and
 * the space between them. The current link sits on a cell filled like an active
 * tab, which slides between links as the reader navigates
 * (`useActiveIndicator`), its icon turning to the brand colour.
 */
/**
 * The scroll area the list sits in. Radix wraps a viewport's content in a
 * `display: table` box that grows to its widest line, which defeated every
 * `truncate` in the list and let the pill run past the edge, so it is put back
 * to a block bounded by the column.
 */
export const SCROLL_AREA =
  "min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:!block";

export function SidebarNavList({ onNavigate }: { onNavigate?: () => void }) {
  const { featured, groups } = useSidebarGroups();
  const pathname = usePathname();
  const { t } = useTranslation("components/sidebar");
  const active = activeLinkHref(
    [...featured, ...groups.flatMap((group) => group.links)].map(
      (link) => link.href,
    ),
    pathname,
  );
  // The pill leaves on the click rather than once the next page has loaded,
  // which can take a while: the link clicked is lit for as long as the reader is
  // still on the page they clicked it from, and the real one takes over after.
  const [clicked, setClicked] = useState<{ href: string; from: string } | null>(
    null,
  );
  const lit = clicked?.from === pathname ? clicked.href : active;
  const [collapsed, toggleGroup] = useCollapsedGroups();
  const today = useToday();
  const fresh = (link: SidebarLink) =>
    today !== null && isRecentlyUpdated(link.id, today);
  const { listRef, style: pillStyle, animated } = useActiveIndicator(
    lit,
    collapsed,
  );

  const item = (link: SidebarLink, isFeatured = false) => (
    <li key={link.id}>
      <SidebarLinkItem
        link={link}
        featured={isFeatured}
        lit={link.href === lit}
        current={link.href === active}
        pillReady={pillStyle !== null}
        fresh={fresh(link)}
        freshLabel={t("new")}
        onNavigate={(event: MouseEvent<HTMLAnchorElement>) => {
          // A modified click opens elsewhere and leaves the reader here, so
          // the pill stays where it is.
          const elsewhere =
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey;
          if (!elsewhere) setClicked({ href: link.href, from: pathname });
          onNavigate?.();
        }}
      />
    </li>
  );

  return (
    <nav ref={listRef} aria-label={t("nav")} className="relative pb-4">
      {pillStyle && (
        <span
          aria-hidden
          style={pillStyle}
          className={cn(
            "pointer-events-none absolute top-0 left-0 bg-fd-secondary/40",
            animated &&
              "transition-[transform,width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          )}
        />
      )}
      <ul className="py-1">
        {featured.map((link) => item(link, true))}
      </ul>
      <div className="h-3" />
      {/* The folding itself is CSS keyed on `html[data-sidebar-collapsed]`,
          which is painted before the first frame, so these rules are what
          keeps a folded group shut on load. One per group, from known ids. */}
      <style>
        {groups
          .map(
            (group) =>
              `html[data-sidebar-collapsed~="${group.id}"] [data-sidebar-group="${group.id}"]{--group-rows:0fr;--group-caret:0deg}`,
          )
          .join("")}
      </style>
      {groups.map((group) => {
        const folded = collapsed.has(group.id);
        const holdsLit = group.links.some((link) => link.href === lit);
        const holdsFresh = group.links.some(fresh);
        return (
          <div
            key={group.id}
            data-sidebar-group={group.id}
            data-folded={folded || undefined}
            className="[--group-caret:90deg] [--group-rows:1fr]"
          >
            <div>
              <button
                type="button"
                // Read by the Markdown twin, which heads each group with it.
                data-nav-group={group.label}
                onClick={() => toggleGroup(group.id)}
                aria-expanded={!folded}
                className={cn(
                  "flex h-9 w-full items-center gap-1.5 px-4 text-xs font-medium transition-colors hover:bg-fd-secondary/20",
                  // A folded group holding the current page says so, since
                  // the pill has nowhere to sit.
                  folded && holdsLit
                    ? "text-brand"
                    : "text-fd-muted-foreground hover:text-fd-foreground",
                )}
              >
                {group.label}
                {/* A folded group would hide its badges, so its title says
                    something inside is new. */}
                {folded && holdsFresh && (
                  <span
                    aria-label={t("new")}
                    className="size-1.5 shrink-0 rounded-full bg-brand"
                  />
                )}
                <CaretRightIcon
                  weight="bold"
                  className="ml-auto size-3 rotate-(--group-caret) transition-[rotate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                />
              </button>
            </div>
            <div
              data-group-body
              className="grid grid-rows-[var(--group-rows)] transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            >
              <div className="min-h-0 overflow-hidden">
                <ul
                  inert={folded}
                  className="pb-2"
                >
                  {group.links.map((link) => item(link))}
                </ul>
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
