"use client";

import { SidebarSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import { NavLogo } from "@/components/nav-logo";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTranslation } from "@/hooks/use-translation";
import { AccountPlacement } from "@/components/account/account-menu";
import { LoginWidget } from "@/components/login-widget";
import { cn } from "@/lib/utils";
import { SCROLL_AREA, SidebarNavList } from "./nav-list";
import { SidebarSupportRow } from "./support-row";
import { useSidebarHidden } from "./use-sidebar-hidden";

/**
 * The desktop navigation column: every page the site offers, always unfolded,
 * so a feature exists for the reader without their hovering the right menu.
 *
 * Sticky beside the page and scrolled on its own. Its header is the height of
 * the page header next to it (`h-14`), so the two rules under them read as one.
 * Hidden below `lg`, where the same list opens as a drawer (`SidebarDrawer`),
 * and when the reader hides it (`html[data-sidebar=hidden]`),
 * where it folds to zero width and the page slides over to take the room.
 */
export function SiteSidebar() {
  const { t } = useTranslation("components/sidebar");
  const [hidden, setHidden] = useSidebarHidden();

  return (
    <aside
      data-site-sidebar
      // Out of the tab order and the accessibility tree while folded away,
      // since it is still in the DOM, only zero pixels wide.
      inert={hidden}
      className={cn(
        "sticky top-0 hidden h-dvh w-72 shrink-0 self-start overflow-hidden border-r border-fd-border bg-fd-background lg:block",
        // Hidden by the reader (`html[data-sidebar=hidden]`, painted before
        // the first frame): it folds to zero width rather than leaving the
        // layout, so the page slides over instead of jumping.
        "in-data-[sidebar=hidden]:w-0 in-data-[sidebar=hidden]:border-r-transparent",
        "transition-[width,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
      )}
    >
      {/* Fixed at the open width, so folding the column clips its content
          rather than squeezing every label onto two lines on the way. */}
      <div className="flex h-full w-72 flex-col">
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-fd-border pr-2 pl-4">
          <NavLogo data-nav-home className="inline-flex items-center gap-2.5 text-[15px] font-semibold" />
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
        {/* The site's own scroll area rather than the browser's bar: a thin
            thumb that shows while the list is hovered, over the links instead
            of beside them. */}
        <ScrollArea type="hover" className={SCROLL_AREA}>
          <SidebarNavList />
        </ScrollArea>
        <SidebarSupportRow />
        {/* The account, pinned under the list rather than in it: the one
            control here that is about the reader instead of the site. */}
        <div className="shrink-0 border-t border-fd-border">
          <LoginWidget placement={AccountPlacement.Sidebar} />
        </div>
      </div>
    </aside>
  );
}
