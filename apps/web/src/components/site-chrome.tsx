import type { ReactNode } from "react";
import type { GlossaryAnchorPayload } from "@unicum.gg/shared";
import { GlossaryAnchorProvider } from "@/components/glossary/anchor-context";
import { TopBar } from "@/components/top-bar";
import { Footer } from "@/components/footer";
import { NavDebug } from "@/components/nav-debug";
import { RatingMetricRoot } from "@/components/rating-metric-root";
import { SiteHeader } from "@/components/sidebar/header";
import { SiteSidebar } from "@/components/sidebar";
import { isFeedbackEnabled } from "@/services/discord/feedback";
import { getGlossaryAnchorPayload } from "@/services/glossary";
import { DEFAULT_LOCALE } from "@/lib/translations";

const NO_ANCHORS: GlossaryAnchorPayload = {
  terms: [],
  bySpecKey: {},
  byLabel: {},
};

// The main site chrome: the funding/online top bar, the sidebar beside the page
// with its header (search and settings) above it, and the footer. The page runs
// the full width the sidebar leaves: the shell lifts the `max-w-7xl` column every
// page and the top strip are built in, rather than each of the forty pages being
// rewritten, so the old width comes back by removing one class. Used by the `(site)` layout for every page, and by the root
// `not-found` so the global 404 keeps the nav + footer (the root layout itself
// is chrome-less so `/docs` can be standalone).
export async function SiteChrome({
  children,
  locale,
}: Readonly<{
  children: ReactNode;
  /** The route's own segment, so the tooltips read the reader's glossary. */
  locale?: string;
}>) {
  // Loaded for the whole group rather than per section, including on the pages
  // that name no term today, and that is the deliberate trade: the anchors are
  // transverse by design, so a table gets its tooltips by someone writing a
  // definition, not by remembering to add a provider above it.
  // `glossary-coverage.ts` prints the payload size so the trade stays visible
  // if it grows.
  //
  // **Read in process rather than over the API, which is the one exception the
  // SDK rule has to make here.** Every page of the site renders this layout, so
  // the loopback fetch the rest of the front is built on was being paid 24.7
  // times a second against production (37,040 calls over 25 minutes, measured
  // 2026-12-08), each one a real HTTP round trip onto our own listener plus a
  // `JSON.parse` of 21 KB, on a web process that was 15% idle at the time. What
  // it bought was nothing: `getGlossaryAnchorPayload` is pure, is already
  // memoized per locale in that same process, and reads the generated glossary
  // modules and the locale dictionaries, so it touches neither the database nor
  // Wargaming, which is what the rule exists to keep out of a page. The
  // endpoint stays, since the browser and the public API both read it; what
  // goes is the site asking itself for a function it is holding.
  //
  // Caught here rather than left to `buildSafe`, which only swallows during
  // `next build` and propagates at runtime by design. This is the layout of
  // every page in the group, so a glossary that fails to load would take the
  // whole site down for a decorative payload: the tooltips are what a failure
  // may cost, and nothing else.
  const anchors = await getGlossaryAnchorPayload(
    locale ?? DEFAULT_LOCALE,
  ).catch((error: unknown) => {
    console.warn("[glossary] anchors unavailable, tooltips disabled:", error);
    return NO_ANCHORS;
  });
  // The page column runs the whole width the sidebar leaves. Its frame was drawn
  // for a centred column, with a rule down each side, and at full width the left
  // one doubled the sidebar's border and the right one boxed the page in. So the
  // column is widened by a pixel each side, which puts those two rules just past
  // its edges, where `overflow-x-clip` below cuts them, while every rule INSIDE
  // the page (two panels side by side) stays. The top bar sits outside that
  // clip and drops its rules instead (`data-site-frame`).
  return (
    <div
      data-site-frame
      className="flex flex-1 flex-col [&_.max-w-7xl]:-mx-px [&_.max-w-7xl]:w-[calc(100%_+_2px)] [&_.max-w-7xl]:max-w-none"
    >
      <NavDebug />
      <RatingMetricRoot />
      <TopBar feedbackEnabled={isFeedbackEnabled()} />
      <div className="flex flex-1">
        <SiteSidebar />
        {/* `overflow-x-clip` because a page's full-width rules
            (`screen-line-*`) reach 100vw either side and would otherwise run
            under the sidebar. */}
        {/* At least the window's height less the top strip (37px, the same
            figure `custom.css` reads), so the sidebar never sets the page's:
            its height follows the scroll, and on a page shorter than it,
            growing it lengthened the page, which moved the scroll, which grew
            it again, and the page shook. Less the strip, not the whole
            window: a full `100dvh` under a 37px strip made every short page
            scroll by exactly 37px, the footer never resting on the bottom
            edge. At this height the column and the sidebar start equal
            (`100dvh - 37px` at scroll 0), and a page between the two heights
            scrolls by d while the sidebar grows by d, so they stay equal. */}
        <div className="flex min-h-[calc(100dvh_-_37px)] min-w-0 flex-1 flex-col overflow-x-clip">
          <SiteHeader />
          <GlossaryAnchorProvider payload={anchors}>
            {/* Pulled up a pixel so a page opening on a full-width rule
                (`screen-line-before`) lays it on the header's own border
                instead of drawing a second line right under it. */}
            <div id="page-content" className="-mt-px flex flex-1 flex-col">
              {children}
            </div>
          </GlossaryAnchorProvider>
          <Footer />
        </div>
      </div>
    </div>
  );
}
