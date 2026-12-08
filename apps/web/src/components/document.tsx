// Installs the in-process SDK loopback (side-effect import, server graph only):
// server-side SDK calls dispatch straight to this build's route handlers instead
// of self-fetching over HTTP, at build (prerender) and at runtime (SSR/ISR).
import "@/services/sdk/loopback";
import { GeistMono } from "geist/font/mono";
import { Figtree } from "next/font/google";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { NavigationProgress } from "@/components/navigation-progress";
import { Provider } from "@/components/provider";
import { WebMcp } from "@/components/script/webmcp";
import { Snowfall } from "@/components/season/snowfall";
import { Toaster } from "@/components/ui/sonner";
import STORAGE from "@/constants/storage";
import { organizationSchema, websiteSchema } from "@/lib/schema-org";
import { localeDir, type Locale } from "@/lib/translations";
import { getChromeDictionaries } from "@/lib/translations.server";
import {
  DEFAULT_RATING_METRIC,
  RATING_METRICS,
  SEASON_WINDOWS,
  WN_FALLBACK_METRIC,
  WN_RATING_METRICS,
  wnRatingMetric,
} from "@unicum.gg/shared";
import "@/app/globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  weight: ["400", "500", "600", "700"],
});

// Inline script ran before paint so CSS rules keyed on
// `html[data-rating-metric]` match the user's choice immediately. The
// server can't read the cookie any more (touching `cookies()` would
// opt every page out of static generation), so the value is hydrated
// from the cookie client-side. `RatingMetricRoot` keeps the attribute
// in sync after cookie changes during the session.
//
// It also paints `html[data-rating-wn]`, the metric a per-vehicle or
// per-window surface shows (`wnRatingMetric`): the reader's own when it is a
// WN rating, WNX when they picked PR or WTR, which exist for neither. The two
// lists are written out from the enum so a metric added there is accepted here
// without anyone remembering this string.
const INITIAL_METRIC_SCRIPT = `(function(){var d=document.documentElement.dataset,all=${JSON.stringify(RATING_METRICS)},wn=${JSON.stringify(WN_RATING_METRICS)},v=${JSON.stringify(DEFAULT_RATING_METRIC)};try{var m=document.cookie.match(/(?:^|;\\s*)${STORAGE.COOKIES.RATING.replace(/\./g, "\\.")}=([^;]+)/);if(m&&all.indexOf(decodeURIComponent(m[1]))>=0){v=decodeURIComponent(m[1]);}}catch(e){}d.ratingMetric=v;d.ratingWn=wn.indexOf(v)>=0?v:${JSON.stringify(WN_FALLBACK_METRIC)};})();`;

// Ran before paint for the same reason as the one above, on the home page's
// live-streamers rail. The rail is what the server renders, so a visitor who
// had dismissed it used to watch it paint and then vanish once React hydrated
// and read `HIDE_STREAMS` out of localStorage. Mirroring that key onto
// `html[data-hide-streams]` here lets the CSS in `globals.css` make the choice
// before the first frame, so the rail is never painted for them.
//
// The preference stays in localStorage rather than moving to a cookie the
// server could read: the home page is `force-static`, and calling `cookies()`
// in it would opt the most-visited page of the site out of static generation
// to serve a handful of people. `LiveSection` keeps the attribute in sync for
// the rest of the session, since this only runs once.
const HIDE_STREAMS_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(STORAGE.LOCAL_STORAGE.HIDE_STREAMS)})==='1'){document.documentElement.dataset.hideStreams='1';}}catch(e){}})();`;

// Ran before paint for the same reason again: a reader who hid the sidebar, or
// folded some of its groups, must not watch them paint and then vanish on
// hydration. Mirrored onto `html[data-sidebar]` and `html[data-sidebar-collapsed]`,
// which the layout is keyed on, and kept in step afterwards by `useSidebarHidden`
// and `useCollapsedGroups`.
const SIDEBAR_SCRIPT = `(function(){try{var c=document.cookie,d=document.documentElement.dataset;if(/(?:^|;\\s*)${STORAGE.COOKIES.SIDEBAR.replace(/\./g, "\\.")}=hidden(?:;|$)/.test(c)){d.sidebar='hidden';}var g=c.match(/(?:^|;\\s*)${STORAGE.COOKIES.SIDEBAR_COLLAPSED.replace(/[.-]/g, "\\$&")}=([^;]+)/);if(g){d.sidebarCollapsed=decodeURIComponent(g[1]);}}catch(e){}})();`;

// Ran before paint so the seasonal decorations (`html[data-season]`) are there
// on the first frame, and so a reader who turned them off never sees them
// flash in (`html[data-season-off]`). The date is the reader's own clock, since
// a static page cannot know what day it is read on (see `@unicum.gg/shared`
// `lib/season`, whose window this is generated from).
const SEASON_SCRIPT = `(function(){var w=${JSON.stringify(SEASON_WINDOWS)},n=new Date(),t=(n.getMonth()+1)*100+n.getDate(),d=document.documentElement.dataset;for(var i=0;i<w.length;i++){var a=w[i].from[0]*100+w[i].from[1],b=w[i].to[0]*100+w[i].to[1];if(a<=b?t>=a&&t<=b:t>=a||t<=b){d.season=w[i].season;break;}}try{if(localStorage.getItem(${JSON.stringify(STORAGE.LOCAL_STORAGE.SEASON_OFF)})==='1'){d.seasonOff='1';}}catch(e){}})();`;

// Ran before the app boots, which is the whole point of it being here.
//
// The video player's YouTube provider keeps a promise per command it has sent
// the iframe and not yet had confirmed, and its `destroy()` rejects every one
// of them with the string `"provider destroyed"`. Closing a video therefore
// throws a handful of rejections for commands that were merely in flight, and
// they are unhandled by construction: the library created most of those
// promises for itself, so there is no call site anywhere to attach a `catch`
// to. In development they surface as a red "Runtime Error" overlay on every
// close, which trains you to ignore the overlay.
//
// It has to run first, not just early: `preventDefault` stops the browser
// logging the rejection but not other listeners, and the dev overlay registers
// its own when the client bundle boots. `stopImmediatePropagation` is what
// keeps it from ever seeing this one.
//
// Matched on that exact reason and nothing else, so a real rejection, including
// any other failure from the same player, still surfaces normally.
const SILENCE_PLAYER_TEARDOWN_SCRIPT = `addEventListener('unhandledrejection',function(e){if(e.reason==='provider destroyed'){e.stopImmediatePropagation();e.preventDefault();}});`;

/**
 * The document itself: fonts, the pre-paint scripts, the global schema, the
 * providers. Rendered by the two root layouts, which is why it is a component
 * rather than one of them.
 *
 * There are two because there are two kinds of page. The site lives under
 * `app/[locale]` and takes its language from the route. `/docs` does not: the
 * reference is generated from the OpenAPI document, so there is nothing there to
 * translate, and giving it 27 addresses would only invite a crawler to read the
 * same English page 27 times.
 */
export async function Document({
  locale,
  children,
  askCookieConsent = true,
  seasonal = true,
}: {
  locale: Locale;
  children: ReactNode;
  /**
   * Whether to draw the cookie banner over this surface.
   *
   * On by default, and turned off for the one page that is read inside
   * the game client rather than in a browser. A player finishing a sign-in
   * in their garage has no browsing to consent to and nothing to carry a
   * preference into: the banner would be a dialog about a different
   * program, sitting over the only sentence they are there to read.
   * Nothing is lost by its absence either, since GA4 is what waits on
   * consent and it has nothing to measure there.
   */
  askCookieConsent?: boolean;
  /**
   * Whether the season draws on this surface.
   *
   * On everywhere but the account link. Snow falling over a page that
   * asks a player to hand over their Wargaming account is the site being
   * playful at the one moment it has to look like it is taking the
   * question seriously, and in the game client's window the flakes read
   * as dust on the screen rather than as weather.
   */
  seasonal?: boolean;
}) {
  // Only what every page shares. Each route layers its own strings over this
  // through `Dictionaries` (see `getChromeDictionaries`).
  const dictionaries = await getChromeDictionaries(locale);

  return (
    <html
      lang={locale}
      dir={localeDir(locale)}
      data-rating-metric={DEFAULT_RATING_METRIC}
      data-rating-wn={wnRatingMetric(DEFAULT_RATING_METRIC)}
      className={`${figtree.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      {/* eslint-disable-next-line @next/next/no-head-element -- the rule is
          about the Pages Router's `next/head`; an App Router root layout renders
          `<head>` itself, and these scripts have to run before paint. */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: INITIAL_METRIC_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: HIDE_STREAMS_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SEASON_SCRIPT }} />
        <script
          dangerouslySetInnerHTML={{ __html: SILENCE_PLAYER_TEARDOWN_SCRIPT }}
        />
      </head>
      <body className="flex min-h-screen flex-col overflow-x-hidden antialiased">
        <NavigationProgress />
        <JsonLd data={websiteSchema()} />
        <JsonLd data={organizationSchema()} />
        <Provider
          locale={locale}
          dictionaries={dictionaries}
          askCookieConsent={askCookieConsent}
        >
          <WebMcp />
          {seasonal ? <Snowfall /> : null}
          {children}
          <Toaster />
        </Provider>
      </body>
    </html>
  );
}
