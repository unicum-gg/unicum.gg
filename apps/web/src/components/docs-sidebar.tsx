"use client";

import { type ReactNode, useState } from "react";
import {
  CaretRightIcon,
  GithubLogoIcon,
  ListIcon,
  SidebarSimpleIcon,
} from "@phosphor-icons/react/dist/ssr";
import type * as PageTree from "fumadocs-core/page-tree";
import { useTreeContext } from "fumadocs-ui/contexts/tree";
import { useDocsLayout } from "fumadocs-ui/layouts/docs";
import { FullSearchTrigger } from "fumadocs-ui/layouts/shared/slots/search-trigger";
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch";
import { NavLogo } from "@/components/nav-logo";
import { SidebarLinkItem } from "@/components/sidebar/link-item";
import { SCROLL_AREA } from "@/components/sidebar/nav-list";
import { useActiveIndicator } from "@/components/sidebar/use-active-indicator";
import { useSidebarHidden } from "@/components/sidebar/use-sidebar-hidden";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import APP from "@/constants/app";
import { usePathname } from "@/hooks/use-pathname";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

/** The easing every sidebar movement on the site uses. */
const EASE =
  "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/**
 * The classes the layout's grid needs for this column: the site's width, and
 * none while the reader has hidden the sidebar (`html[data-sidebar=hidden]`,
 * the same preference as on the rest of the site, painted before the first
 * frame), with the column folding rather than jumping.
 */
export const DOCS_SIDEBAR_GRID = cn(
  "md:[--fd-sidebar-width:18rem] md:in-data-[sidebar=hidden]:[--fd-sidebar-width:0px]",
  "transition-[grid-template-columns]",
  EASE,
);

/**
 * The API reference's sidebar, drawn like the site's own.
 *
 * Takes the place of fumadocs' sidebar (`slots.sidebar.root`) rather than
 * restyling it: restyled, it would follow fumadocs' internal class names, which
 * move between releases, and would still not be ours. This is the site's
 * column, built from the same parts: the logo row with its hide button, the
 * folding group titles, the link rows (`SidebarLinkItem`) and the sliding pill
 * (`useActiveIndicator`), filled with the endpoint tree, one group per tag, each
 * endpoint with its method at the end of the row.
 *
 * Fumadocs keeps the grid, the search and the mobile header: the column fills
 * the grid area it reserves (`DOCS_SIDEBAR_GRID`), and below `md` the same list
 * opens in the site's drawer on fumadocs' own open state, so its header button
 * still works.
 */
export function DocsSidebar() {
  const { t } = useTranslation("components/sidebar");
  const { slots } = useDocsLayout();
  const { open, setOpen } = slots.sidebar.useSidebar();
  const [hidden, setHidden] = useSidebarHidden();

  return (
    <>
      <div
        className="sticky top-0 z-20 h-dvh w-(--fd-sidebar-width) overflow-hidden [grid-area:sidebar] max-md:hidden"
        inert={hidden}
      >
        {/* Fixed at the open width, so folding the column clips the list
            rather than squeezing every label onto two lines on the way. The
            box around it takes the column's width rather than its content's,
            or the grid would size its margin column to fit the 288 pixels
            inside and the column would never fold. */}
        <aside className="flex h-full w-72 flex-col border-r border-fd-border bg-fd-background">
          <div className="flex h-14 shrink-0 items-center gap-2 border-b border-fd-border pr-2 pl-4">
            <NavLogo className="inline-flex items-center gap-2.5 text-[15px] font-semibold" />
            <button
              type="button"
              onClick={() => setHidden(true)}
              aria-label={t("hide")}
              title={t("hide")}
              className="ml-auto grid size-8 place-items-center text-fd-muted-foreground transition-colors hover:bg-fd-secondary/20 hover:text-fd-foreground"
            >
              <SidebarSimpleIcon className="size-[18px]" />
            </button>
          </div>
          <DocsSidebarBody />
        </aside>
      </div>
      {/* What stands in for the column once it is hidden, as on the site: the
          menu button and the logo, where the column's own logo row was. In the
          page's flow at its top rather than fixed, so it never sits over an
          endpoint once the reader scrolls. */}
      <div
        className={cn(
          "absolute top-0 left-0 z-20 flex h-14 items-center gap-1 px-2 transition-[opacity,visibility] max-md:hidden",
          EASE,
          hidden ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <button
          type="button"
          onClick={() => setHidden(false)}
          aria-label={t("show")}
          title={t("show")}
          className="grid size-9 place-items-center text-fd-muted-foreground transition-colors hover:bg-fd-secondary/20 hover:text-fd-foreground"
        >
          <ListIcon className="size-5" />
        </button>
        <NavLogo className="mr-3 inline-flex items-center gap-2.5 text-[15px] font-semibold" />
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 gap-0 p-0 md:hidden">
          <SheetTitle className="flex h-14 shrink-0 items-center border-b border-fd-border px-4">
            <NavLogo className="inline-flex items-center gap-2.5 text-[15px] font-semibold" />
          </SheetTitle>
          <DocsSidebarBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}

/** The search, the tree, and the theme and source links at the foot. */
function DocsSidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation("components/sidebar");
  const { root } = useTreeContext();
  const pathname = usePathname();
  const folders = root.children.filter(
    (node): node is PageTree.Folder => node.type === "folder",
  );
  const pages = root.children.filter(
    (node): node is PageTree.Item => node.type === "page",
  );
  const holds = (folder: PageTree.Folder) =>
    folder.children.some(
      (node) => node.type === "page" && node.url === pathname,
    );
  // Folded except the group holding the page being read: sixteen tags opened
  // at once would be one long scroll of every endpoint.
  const [folded, setFolded] = useState<ReadonlySet<string>>(
    () => new Set(folders.filter((f) => !holds(f)).map(folderKey)),
  );
  const toggle = (key: string) =>
    setFolded((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const lit = [...pages, ...folders.flatMap((f) => f.children)].some(
    (node) => node.type === "page" && node.url === pathname,
  )
    ? pathname
    : null;
  const { listRef, style: pillStyle, animated } = useActiveIndicator(
    lit,
    folded,
  );

  const row = (page: PageTree.Item) => (
    <li key={page.url}>
      <SidebarLinkItem
        link={{
          id: page.url,
          label: <EndpointLabel name={page.name} />,
          href: page.url,
          icon: null,
        }}
        lit={page.url === lit}
        current={page.url === pathname}
        pillReady={pillStyle !== null}
        onNavigate={() => onNavigate?.()}
      />
    </li>
  );

  return (
    <>
      <div className="shrink-0 border-b border-fd-border p-3">
        <FullSearchTrigger className="w-full rounded-full" />
      </div>
      <ScrollArea type="hover" className={SCROLL_AREA}>
        <nav
          ref={listRef}
          aria-label={t("api-reference")}
          className="relative py-2"
        >
          {pillStyle && (
            <span
              aria-hidden
              style={pillStyle}
              className={cn(
                "pointer-events-none absolute top-0 left-0 bg-fd-secondary/40",
                animated && cn("transition-[transform,width,height]", EASE),
              )}
            />
          )}
          {pages.length > 0 && <ul className="pb-2">{pages.map(row)}</ul>}
          {folders.map((folder) => {
            const key = folderKey(folder);
            const isFolded = folded.has(key);
            return (
              <div key={key} data-folded={isFolded || undefined}>
                <button
                  type="button"
                  onClick={() => toggle(key)}
                  aria-expanded={!isFolded}
                  className={cn(
                    "flex h-9 w-full items-center gap-1.5 px-4 text-xs font-medium transition-colors hover:bg-fd-secondary/20",
                    // A folded group holding the current page says so, since
                    // the pill has nowhere to sit.
                    isFolded && holds(folder)
                      ? "text-brand"
                      : "text-fd-muted-foreground hover:text-fd-foreground",
                  )}
                >
                  {folder.name}
                  <CaretRightIcon
                    weight="bold"
                    className={cn(
                      "ml-auto size-3 transition-[rotate]",
                      EASE,
                      !isFolded && "rotate-90",
                    )}
                  />
                </button>
                <div
                  data-group-body
                  className={cn(
                    "grid transition-[grid-template-rows]",
                    EASE,
                    isFolded ? "grid-rows-[0fr]" : "grid-rows-[1fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <ul inert={isFolded} className="pb-2">
                      {folder.children
                        .filter(
                          (node): node is PageTree.Item => node.type === "page",
                        )
                        .map(row)}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </ScrollArea>
      <div className="flex h-14 shrink-0 items-center gap-2 border-t border-fd-border px-4">
        <a
          href={APP.EXTERNAL.GITHUB}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="GitHub"
          className="grid size-9 place-items-center text-fd-muted-foreground transition-colors hover:text-fd-foreground"
        >
          <GithubLogoIcon weight="fill" className="size-5" />
        </a>
        <ThemeSwitch className="ml-auto" />
      </div>
    </>
  );
}

/**
 * An endpoint's name with its method at the end of the row.
 *
 * Fumadocs hands the name over already composed, the title, a space and the
 * method badge, so the badge sat right after the words. It is pinned to the
 * row's edge here (the link is `relative`) and the title truncates short of it,
 * so a long name loses its end rather than its method. Placed with CSS rather
 * than taken apart: past the first rows the server streams the name as a lazy
 * chunk, which renders but cannot be read on the client, so taking it apart
 * worked on the first rows of a group and nowhere after.
 */
function EndpointLabel({ name }: { name: ReactNode }) {
  return (
    <span className="block truncate pr-10 [&>span:last-child]:absolute [&>span:last-child]:top-1/2 [&>span:last-child]:right-4 [&>span:last-child]:-translate-y-1/2">
      {name}
    </span>
  );
}

/** A folder's stable key: its id where fumadocs gave one, else its name. */
function folderKey(folder: PageTree.Folder): string {
  return folder.$id ?? String(folder.name);
}
