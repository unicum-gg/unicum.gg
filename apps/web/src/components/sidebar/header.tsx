"use client";

import { useState } from "react";
import {
  DiscordLogoIcon,
  GithubLogoIcon,
  ListIcon,
} from "@phosphor-icons/react/dist/ssr";
import { SearchTrigger } from "fumadocs-ui/layouts/shared/slots/search-trigger";
import { SearchBarTrigger } from "@/components/search/trigger";
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch";
import { AccountPlacement } from "@/components/account/account-menu";
import { LoginWidget } from "@/components/login-widget";
import { NavLogo } from "@/components/nav-logo";
import { NavSelectors } from "@/components/nav-selectors";
import { SeasonToggle } from "@/components/season/season-toggle";
import { SidebarSupportRow } from "./support-row";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import APP from "@/constants/app";
import { useTranslation } from "@/hooks/use-translation";
import { SCROLL_AREA, SidebarNavList } from "./nav-list";
import { useSidebarHidden } from "./use-sidebar-hidden";

/** A product name, which stays in English in every language, like GitHub's. */
const DISCORD = "Discord";

/**
 * The page header beside the sidebar: the search, as wide as the row allows,
 * then the reader's settings on the right, where the navbar kept them.
 *
 * The menu button and the logo show only where the sidebar does not (below
 * `lg`, or once hidden): on a phone the button opens the list as a drawer, on a
 * desktop it brings the column back.
 */
export function SiteHeader() {
  const { t } = useTranslation("components/sidebar");
  const [, setHidden] = useSidebarHidden();
  const [drawer, setDrawer] = useState(false);

  const openMenu = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) setHidden(false);
    else setDrawer(true);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-fd-border bg-fd-background/80 px-4 backdrop-blur-lg">
      {/* Stands in for the sidebar where it is not: always below `lg`, where
          it is a drawer, and on a desktop once the reader hid it, widening
          and fading in as the column folds and out as it comes back. */}
      <div
        data-sidebar-absent
        className="-ml-2 flex max-w-64 items-center gap-1 overflow-hidden transition-[max-width,opacity,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:invisible lg:max-w-0 lg:opacity-0 lg:in-data-[sidebar=hidden]:visible lg:in-data-[sidebar=hidden]:max-w-64 lg:in-data-[sidebar=hidden]:opacity-100"
      >
        <button
          type="button"
          onClick={openMenu}
          aria-label={t("open")}
          title={t("open")}
          className="grid size-9 place-items-center text-fd-muted-foreground transition-colors hover:bg-fd-secondary/20 hover:text-fd-foreground"
        >
          <ListIcon className="size-5" />
        </button>
        <NavLogo className="mr-3 inline-flex items-center gap-2.5 text-[15px] font-semibold" />
      </div>
      <SearchBarTrigger className="hidden max-w-xl flex-1 rounded-full sm:flex" />
      <div className="ml-auto flex items-center gap-2">
        <SearchTrigger className="sm:hidden" />
        <SeasonToggle />
        <ThemeSwitch className="hidden md:flex" />
        <div className="hidden md:block">
          <NavSelectors />
        </div>
        <a
          href={APP.EXTERNAL.DISCORD}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={DISCORD}
          className="hidden size-9 place-items-center text-fd-muted-foreground transition-colors hover:text-fd-foreground xl:grid"
        >
          <DiscordLogoIcon weight="fill" className="size-5" />
        </a>
        <a
          href={APP.EXTERNAL.GITHUB}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="GitHub"
          className="hidden size-9 place-items-center text-fd-muted-foreground transition-colors hover:text-fd-foreground xl:grid"
        >
          <GithubLogoIcon weight="fill" className="size-5" />
        </a>
      </div>
      {/* The holiday garland, drawn entirely by `globals.css` and shown only
          while `html[data-season]` is set. */}
      <div data-garland aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="w-72 gap-0 p-0">
          <SheetTitle className="flex h-14 shrink-0 items-center border-b border-fd-border px-4">
            <NavLogo className="inline-flex items-center gap-2.5 text-[15px] font-semibold" />
          </SheetTitle>
          <ScrollArea type="hover" className={SCROLL_AREA}>
            <SidebarNavList onNavigate={() => setDrawer(false)} />
          </ScrollArea>
          <SidebarSupportRow />
          <div className="shrink-0 border-t border-fd-border">
            <LoginWidget placement={AccountPlacement.Sidebar} />
          </div>
          <div className="border-t border-fd-border p-4 md:hidden">
            <NavSelectors />
            <ThemeSwitch className="mt-3 w-fit" />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
