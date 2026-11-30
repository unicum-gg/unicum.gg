"use client";

import Link from "@/components/link";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { FeedbackWidget } from "./feedback/feedback-widget";
import { LoginWidget } from "./login-widget";
import { NotificationBell } from "./notifications/bell";
import { MiniFundingBar } from "./support/mini-funding-bar";
import { PlayersOnline } from "./players-online";

/**
 * The persistent top strip over a subtle accent gradient: players online on the
 * left, the community funding bar in the middle, and the "Support us" CTA plus
 * the login widget on the right. Present on every page so the funding progress
 * and call to action are always in view.
 *
 * A Client Component, so its label reads the interface language off the context
 * rather than needing it threaded in: the 404 boundary renders this chrome and
 * has no route params to read the language from.
 */
export function TopBar({ feedbackEnabled }: { feedbackEnabled: boolean }) {
  const { t } = useTranslation("components/top-bar");

  return (
    <div className="relative border-b border-fd-border bg-fd-background">
      {/* The sidebar's rule carried up through the strip, so the column reads
          as running to the top of the window. Drawn the way the sidebar draws
          it, as the right border of a box of the same width rather than a
          1px line placed at its edge: the browser snaps a border and a
          positioned box differently at any zoom that is not 100%, and the
          line then sat half a pixel off and looked thicker. Folds away with
          the sidebar (same width transition), absent below `lg`. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-72 border-r border-fd-border transition-[width,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:block lg:in-data-[sidebar=hidden]:w-0 lg:in-data-[sidebar=hidden]:border-r-transparent"
      />
      <div className="mx-auto w-full max-w-7xl">
        <div className="relative flex h-9 items-center justify-between gap-2 border-x border-fd-border px-4 in-data-site-frame:border-x-0 text-xs sm:gap-3">
          {/* The slot stays even when the counter has nothing to show, so
              `justify-between` still has a left edge to push the right-hand
              group against. Without it, a Wargaming outage moves "Support
              us" and the login widget across to the other side of the
              strip, which reads as a different page rather than as a
              missing number. */}
          <div className="shrink-0">
            <PlayersOnline />
          </div>
          {/* `min-w-0` so the signed-in nickname is what truncates when the
              strip runs out of room, rather than the row overflowing the page
              and taking the horizontal scrollbar with it. */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {/* /support is also linked from the footer; the persistent
                top-bar CTA doesn't need to prefetch it too. It is the only
                place the navigation offers it, the "More" menu included.
                Said here for years and never actually set, so the page was
                still fetching the whole of /support on every view. */}
            <Link
              href={ROUTES.SUPPORT}
              prefetch="intent"
              className="shrink-0 font-medium text-brand-strong transition-opacity hover:opacity-80"
            >
              {t("support")}
            </Link>
            {feedbackEnabled && <FeedbackWidget />}
            {/* At every width, unlike the account beside it: the sidebar
                carries the account on a desktop, but news belongs where the
                eye already is. Renders nothing while signed out. */}
            <NotificationBell />
            {/* Shown where the sidebar is not (below `lg`, or folded away),
                which carries the account at its foot otherwise. */}
            <span className="flex min-w-0 lg:hidden lg:in-data-[sidebar=hidden]:flex">
              <LoginWidget />
            </span>
          </div>
          {/* Centered on the page content (the column right of the sidebar's
              rule, the whole strip once the sidebar is folded away or below
              `lg`) rather than on the leftover space between the two
              asymmetric sides. Hidden on small screens where the sides would
              leave no room. */}
          <div className="pointer-events-none absolute inset-y-0 right-0 left-0 hidden items-center justify-center transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:flex lg:left-72 lg:in-data-[sidebar=hidden]:left-0">
            <div className="pointer-events-auto">
              <MiniFundingBar />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
