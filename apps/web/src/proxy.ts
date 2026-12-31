import { NextResponse, type NextRequest } from "next/server";
import PAGINATION from "@/constants/pagination";
import STORAGE from "@/constants/storage";
import { parsePageNumber } from "@/lib/page-number";
import { matchesAnyRoute } from "@/lib/route-match";
import {
  DEFAULT_LOCALE,
  getPreferredLocale,
  localizePath,
  splitLocale,
} from "@/lib/translations";
import {
  PAGINATED_PAGES,
  REGIONAL_PAGES,
  REGIONLESS_HANDLERS,
  REGIONLESS_PAGES,
  ROOT_HANDLERS,
  UNLOCALIZED_PAGES,
} from "@/proxy-routes.generated";
import {
  PARTNER_BY_PATH,
  type Partner,
  partnerDestination,
} from "@unicum.gg/core/partners";
import { isRegion, Region, regionFromPathname } from "@unicum.gg/wargaming";
// Narrow subpaths rather than the barrel, which is the one exception to the
// barrel rule: the barrel pulls `env.ts`, whose validation throws without the
// server's variables, and that made this file impossible to load in a unit
// test (`proxy.test.ts`), which is where every URL rule below is pinned.
import { regionHas } from "@unicum.gg/shared/regions/capabilities";
import {
  capabilityForPath,
  isCrossRegionPage,
} from "@unicum.gg/shared/regions/sections";
import { looksLikeTankId } from "@unicum.gg/shared/wot/tanks/slug";

const PATHNAME_HEADER = "x-pathname";
const LOCALE_HEADER = "x-locale";
/** The route that answers 404 for a section the region does not serve, at
 * `app/[locale]/(site)/__unserved`. A static segment, because Next matches one
 * before any dynamic sibling: that is what makes it beat `[region]`, and what
 * a sentinel appended to the section's own URL could never do. */
const UNSERVED_PATH = "/__unserved";
/** `/{region}/tanks/{id}` with digits for an id, optionally followed by a tab.
 * The locale prefix is already off `rest` by the time this is tested. Digits
 * alone do not make an id: `looksLikeTankId` is checked on the captured group,
 * since `/eu/tanks/720` is the Object 720's slug and must reach its page. */
const NUMERIC_TANK = /^\/(?:eu|na|asia)\/tanks\/(\d+)(?:\/[a-z-]+)?$/;

/**
 * A chat conversation's address, `/chat/<id>`. It is served by the `/chat`
 * page, which reads the id from the address bar: the page is static, and a
 * route per conversation would hold one ISR entry for each of them, private
 * ones included, where this holds one for all.
 */
const CHAT_CONVERSATION = /^\/chat\/[A-Za-z0-9_-]{8,64}$/;

/**
 * Whether `path` names a section of a region that does not serve it.
 *
 * A region is not all-or-nothing any more: it declares what it serves, so
 * `/cn/players/Straik` can be a URL that will never exist while `/cn/tanks`
 * is a page. Answered here, at the one place every page URL and every
 * `/api/<region>/...` URL already passes through, rather than in each of the
 * eighty-five route handlers and thirty pages below, where one forgotten copy
 * is a 500 against a table that was never migrated.
 *
 * `path` is the public path with any locale prefix already removed, and with
 * the `/api` prefix still on it for an API call, which is why the region is
 * taken from the first segment after it rather than from the first segment.
 */
function servesSection(path: string): boolean {
  const scoped = path.startsWith("/api/") ? path.slice(4) : path;
  const region = regionFromPathname(scoped);
  if (!region) return true;
  const capability = capabilityForPath(scoped.slice(region.length + 1) || "/");
  return capability === null || regionHas(region, capability);
}

/**
 * Where a region-less URL stands, given the pages that actually exist. Both
 * lists are derived from the filesystem by `scripts/generate-page-routes.ts`,
 * so a section added or a shortcut removed changes this behaviour by existing.
 * Nothing below enumerates a path by hand.
 */
function regionlessKind(
  pathname: string,
): "served" | "needs-region" | "cross-region" | "other" {
  // A page that pools every realm is nobody's regional twin: it is neither
  // redirected to one nor read as Europe's (see `CROSS_REGION_PAGES`).
  if (isCrossRegionPage(pathname)) return "cross-region";
  // A sitemap or a text file is not a page: leave it where it is, even when a
  // sibling `[slug]` pattern would match it (`/maps/sitemap.xml`).
  if (matchesAnyRoute(pathname, REGIONLESS_HANDLERS)) return "other";
  if (!matchesAnyRoute(pathname, REGIONAL_PAGES)) return "other";
  // A catalogue (`/tanks`, `/players`) has a page of its own AND a regional
  // twin; an item (`/tanks/is-7`, `/players/Straik`) only has the twin.
  return matchesAnyRoute(pathname, REGIONLESS_PAGES) ? "served" : "needs-region";
}

/**
 * The region-less address of an EU page that has one (`/eu/clans/onslaught`
 * is `/clans/onslaught`), or null.
 *
 * The page itself sends the reader there, through a `redirect()` made while
 * rendering, and that redirect never reaches the Markdown converter in a form
 * it can follow: every such `.md` answered 404 (`/eu/players.md`,
 * `/eu/clans/onslaught.md`) while its region-less twin answered 200. So the
 * Markdown twin is resolved onto the canonical page here, before the page is
 * ever rendered. The home page is left out: its region-less address is `/`,
 * whose twin is `/index.md`, which a locale prefix cannot be put in front of.
 */
function euCanonicalPath(path: string): string | null {
  if (regionFromPathname(path) !== Region.EU) return null;
  const sub = path.slice(`/${Region.EU}`.length);
  if (!sub || sub === "/") return null;
  // `/eu/battles` is not `/battles`: that address is every server at once, so
  // Europe's view of the catalogue is a page in its own right.
  if (isCrossRegionPage(sub)) return null;
  return matchesAnyRoute(sub, REGIONLESS_PAGES) ? sub : null;
}

/**
 * A sitemap's public address is file-like, so its pages read `sitemap-3.xml`
 * while App Router can only name a dynamic segment as a whole folder
 * (`…/sitemap.xml/[id]`). The mapping used to be a `next.config` rewrite, which
 * runs AFTER this proxy: once the locale port started prefixing every path, the
 * pattern no longer matched anything and every paginated sitemap 404ed, the
 * section one carrying the `hreflang` alternates included.
 *
 * It is answered here rather than restored there because the two cannot be kept
 * apart: whatever rewrites a sitemap has to agree with whatever adds the locale
 * prefix, and only one of them can run first.
 */
const PAGINATED_SITEMAP = /^(.*)\/sitemap-(\d+)\.xml$/;

/**
 * The route behind a sitemap URL, or null when the path is not one.
 *
 * A sitemap is read by a crawler and lists absolute URLs it builds itself, so
 * it has ONE address and one language: serving it per visitor would publish the
 * same file at 36 of them and let a CDN cache a redirect onto a file whose
 * whole job is to be fetched by machines that never negotiate.
 */
function sitemapRoute(pathname: string): string | null {
  const paginated = PAGINATED_SITEMAP.exec(pathname);
  if (!paginated && !pathname.endsWith("/sitemap.xml")) return null;
  const route = paginated
    ? `${paginated[1]}/sitemap.xml/${paginated[2]}`
    : pathname;
  // The index and its pages live beside `app/[locale]`; a section's lives
  // inside it, and is served in the language the entries are written in.
  return matchesAnyRoute(route, ROOT_HANDLERS)
    ? route
    : `/${DEFAULT_LOCALE}${route}`;
}

/**
 * Where page N of a list is served from, or null when nothing serves one.
 *
 * A page of a table is `?page=N` to everyone outside: it is what Google
 * documents, it is what a reader can paste, and it keeps a section at one path
 * whatever page of it they are on. A statically rendered page cannot read a
 * query param though (`force-static` hands back an empty one, deliberately), so
 * the page would only appear after hydration, which is precisely what a crawler
 * does not wait for. So the query form is resolved here onto a route that names
 * the page as a segment, exactly as `sitemap-3.xml` is resolved onto
 * `sitemap.xml/[id]`, and for the same reason: App Router can only name a
 * dynamic value as a folder.
 *
 * The alternative was to let the section read `searchParams`, which turns the
 * whole route dynamic for every reader, first page included. These are the most
 * visited pages on the site and most of what reaches them is a crawler, so the
 * cost of that would have been real and permanent, where this one is one
 * cache entry per page anybody actually asks for.
 */
function paginatedRoute(rest: string, search: URLSearchParams): string | null {
  const page = parsePageNumber(search.get(PAGINATION.PARAM));
  if (page === null) return null;
  const route = `${rest === "/" ? "" : rest}/${PAGINATION.SEGMENT}/${page}`;
  return matchesAnyRoute(route, PAGINATED_PAGES) ? route : null;
}

/**
 * A section's own address, given one of its `/page/<n>` routes.
 *
 * Those are internal: the reader's URL is the query form, and this is the half
 * that keeps it that way. Without it the same page of the same list would be
 * served at two addresses, which is the duplicate a canonical is supposed to be
 * resolving rather than creating.
 */
function pageSegmentRedirect(
  rest: string,
): { pathname: string; page: number | null } | null {
  if (!matchesAnyRoute(rest, PAGINATED_PAGES)) return null;
  const segments = rest.split("/");
  const page = parsePageNumber(segments.at(-1));
  // Drop `/page/<n>`; a first page (or an unparseable one) goes to the bare
  // section, since that is the address it already has.
  return { pathname: `/${segments.slice(1, -2).join("/")}`, page };
}

/**
 * A redirect decided from who is asking, not from the URL.
 *
 * The region and the locale redirects both read a cookie, and the locale one
 * additionally reads `Accept-Language`, so the same address answers differently
 * per visitor. The site serves HTML through a CDN cache rule, and a cached 307
 * is the worst possible outcome here: one German first-time visitor would pin
 * `/tanks` to `/de/tanks` for everyone behind that cache, English readers
 * included. `Vary` names both inputs and `private` keeps it out of any shared
 * cache at all, which is the guarantee that matters, since `Vary: Cookie` is
 * effectively uncacheable anyway and not every cache honours it the same way.
 */
function perVisitorRedirect(url: URL): NextResponse {
  const response = NextResponse.redirect(url);
  response.headers.set("Vary", "Cookie, Accept-Language");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/**
 * Send a page to the Markdown converter, keeping the address it was asked at.
 *
 * The slug keeps the locale prefix, so the page the route fetches back is the
 * one in the language that was asked for.
 */
function markdownRewrite(
  req: NextRequest,
  pathname: string,
  isMdSuffix: boolean,
): NextResponse {
  const clean = isMdSuffix ? pathname.slice(0, -".md".length) : pathname;
  const slug = clean === "/" || clean === "" ? "index" : clean.replace(/^\//, "");
  const url = req.nextUrl.clone();
  url.pathname = `/api/md/${slug}`;
  return NextResponse.rewrite(url);
}

/**
 * Serve a creator's vanity URL, counting the click on the way out.
 *
 * This used to be a `next.config` redirect, and the move is what made the
 * counting possible at all: Next runs those BEFORE the proxy, so nothing here
 * ever saw `/remi`. The redirect itself is unchanged for whoever follows it,
 * same destination and the same attribution.
 *
 * Two things are deliberate. The count is fire-and-forget behind a dynamic
 * import, so the redirect leaves at the same moment it always did and a Redis
 * that is down, or a module that fails to load, costs a tally rather than a
 * visitor; it also keeps ioredis off the path every other request takes. And
 * the response refuses to be cached, which is the part that would otherwise
 * make the whole thing lie: a 307 held at the edge is served to everybody who
 * follows the link afterwards without ever reaching us, so the counter would
 * report one click for a stream that sent a hundred.
 */
function partnerRedirect(req: NextRequest, partner: Partner): NextResponse {
  void import("@unicum.gg/core/partners/hits")
    .then((hits) => hits.recordPartnerHit(partner.slug))
    .catch(() => {});
  const { pathname, utm } = partnerDestination(partner);
  const url = req.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  for (const [param, value] of Object.entries(utm)) {
    url.searchParams.set(param, value);
  }
  // Temporary: the target is a partnership, not a permanent fact about the URL.
  // A permanent redirect would be cached by browsers long after it ends.
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export function proxy(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  // A creator's vanity URL, before anything else touches the path: it is an
  // exact match on a handful of strings, it carries no locale and no region,
  // and it leaves the site's own routing untouched.
  const partner = PARTNER_BY_PATH.get(pathname);
  if (partner) return partnerRedirect(req, partner);

  // Everything that is not a page: the API, `robots.txt`, the sitemap index,
  // `llms.txt`, the agent discovery files. They live outside `app/[locale]`, so
  // prefixing them would point at a route that does not exist, and they carry no
  // region. The API is matched by prefix rather than through the generated list
  // because the list deliberately excludes it: there are a hundred of them and
  // none is ever a page.
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/.well-known/") ||
    matchesAnyRoute(pathname, ROOT_HANDLERS)
  ) {
    // An endpoint under a region that does not serve this section does not
    // exist, so it answers like any unknown route rather than reaching a
    // handler that would query a table this region has none of. Checked here
    // rather than below, because the line above is where an API path leaves
    // this function.
    if (!servesSection(pathname)) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.next();
  }

  // The language the URL itself names, and what is left of it. The default
  // locale is served with no prefix, so a path carrying none is already in it.
  const { locale: pathLocale, rest, prefixed } = splitLocale(pathname);

  // `/en/tanks` is a second address for `/tanks`. Send it to the canonical one
  // rather than serving the same page twice: permanent, because unlike the
  // region below, which follows a cookie, this one is a property of the URL
  // and can never point somewhere else.
  if (prefixed && pathLocale === DEFAULT_LOCALE) {
    const url = req.nextUrl.clone();
    url.pathname = rest;
    return NextResponse.redirect(url, 308);
  }

  // A page of a list has one public address, `?page=N`, so the route that serves
  // it is sent back there and `?page=1` is sent to the bare section. Permanent,
  // like the `/en/` redirect above and unlike the region one: this is a property
  // of the URL rather than of who asked for it. Before everything below, so no
  // other rule ever sees an address that is about to stop existing.
  const fromSegment = pageSegmentRedirect(rest);
  if (fromSegment) {
    const url = req.nextUrl.clone();
    url.pathname = fromSegment.pathname;
    if (fromSegment.page === null) url.searchParams.delete(PAGINATION.PARAM);
    else url.searchParams.set(PAGINATION.PARAM, String(fromSegment.page));
    return NextResponse.redirect(url, 308);
  }
  const pageParam = req.nextUrl.searchParams.get(PAGINATION.PARAM);
  if (pageParam !== null && parsePageNumber(pageParam) === null) {
    const url = req.nextUrl.clone();
    url.searchParams.delete(PAGINATION.PARAM);
    return NextResponse.redirect(url, 308);
  }

  // A sitemap, at its one address: the `sitemap-N.xml` pages resolved onto the
  // route that serves them, a prefixed variant sent back to the bare path, and
  // neither the region nor the language redirect below ever reached.
  const sitemap = sitemapRoute(rest);
  if (sitemap) {
    if (prefixed) {
      const url = req.nextUrl.clone();
      url.pathname = rest;
      return NextResponse.redirect(url, 308);
    }
    const url = req.nextUrl.clone();
    url.pathname = sitemap;
    return NextResponse.rewrite(url);
  }

  // Serve a Markdown rendering of any page through two triggers: a `.md` suffix
  // on the URL (shareable, indexable) or an `Accept: text/markdown` header (for
  // agents and LLMs). Both rewrite to the `/api/md/[...slug]` route, which
  // re-fetches the page HTML and converts `#page-content`. The fetch it makes
  // carries `Accept: text/html`, so it never re-enters this branch.
  //
  // Decided HERE rather than where it is acted on, because the unlocalized
  // block below returns before it: `/docs` is a page like any other to an agent,
  // and answering its `Accept: text/markdown` with the HTML shell is worse than
  // not offering Markdown at all, since the caller has no way to tell.
  const accept = req.headers.get("accept") || "";
  const isMdSuffix = pathname.endsWith(".md");
  const isApiRoute = pathname.startsWith("/api/");
  // Files already served as plain text (`/llms.txt`, `/robots.txt`,
  // `/sitemap.xml`) are not pages, so there is no `#page-content` to convert.
  // Without this, an agent asking for `text/markdown` (exactly the kind of
  // client that fetches `/llms.txt`) would be rewritten into the converter and
  // get a 404 instead of the file.
  const isFile = /\.[^/.]+$/.test(pathname) && !isMdSuffix;
  const wantsMarkdown =
    !isApiRoute && !isFile && (isMdSuffix || accept.includes("text/markdown"));
  // The page a `.md` is the twin of. Every routing decision below is about
  // that page, so it is made on the path without the suffix: with it,
  // `/clans/onslaught.md` matched `/clans/[tag]` and not the region-less
  // `/clans/onslaught`, so it was read as a clan named "onslaught.md" that needs
  // a region and sent to `/eu/clans/onslaught.md`. `/clans.md` escaped only
  // because no pattern matched it at all.
  const pageRest = isMdSuffix ? rest.slice(0, -".md".length) || "/" : rest;

  // A page that lives outside `app/[locale]` has one address in one language,
  // because there is nothing on it to translate: `/docs` is generated from the
  // OpenAPI document. Serve it as asked, and send a prefixed variant (a stale
  // link, a hand-typed URL) back to the bare path rather than 404ing it.
  if (matchesAnyRoute(rest, UNLOCALIZED_PAGES)) {
    if (prefixed) {
      const url = req.nextUrl.clone();
      url.pathname = rest;
      return NextResponse.redirect(url, 308);
    }
    if (wantsMarkdown) return markdownRewrite(req, pathname, isMdSuffix);
    // Two representations at one address, so a CDN must not serve the HTML to
    // the next caller asking for Markdown.
    const passthrough = NextResponse.next();
    passthrough.headers.set("Vary", "Accept");
    return passthrough;
  }

  // A prefix is the reader's answer for this URL. Without one, fall back to
  // what they have chosen before, then to what their browser advertises.
  const locale = prefixed ? pathLocale : getPreferredLocale(req);

  const stored = req.cookies.get(STORAGE.COOKIES.REGION)?.value;
  const region = stored && isRegion(stored) ? stored : Region.EU;

  // Same for a page: rewrite onto the one route whose whole job is to call
  // `notFound()`, so Next renders the site's own not-found rather than a shell
  // whose every panel is empty.
  //
  // The sentinel was appended to the section's own URL first, on the idea that
  // `/cn/players/__unserved` matches nothing. It matches `players/[nickname]`,
  // so the reader got a player profile rendered for a player of that name,
  // which queried `cn_players`, a table the realm does not have, and answered
  // with the Wargaming error card. A dynamic segment accepts any string, so no
  // path built out of one is ever a 404. English escaped it only because
  // `localizePath` drops the prefix in the default language, which left `cn`
  // to be read as the locale segment and matched nothing by accident.
  if (!servesSection(pageRest)) {
    const url = req.nextUrl.clone();
    // Always prefixed, like the page rewrite below, and for the same reason:
    // this is the route's internal address under `app/[locale]`. Unprefixed,
    // `/__unserved` would be read as the locale and answered by the home page.
    url.pathname = `/${locale}${UNSERVED_PATH}`;
    return NextResponse.rewrite(url);
  }

  const kind = regionlessKind(pageRest);
  // Send a region-less URL to its regional page when it has no page of its own
  // (an item: `/tanks/is-7`, `/players/Straik`, guessed constantly and a 404
  // until now), or when the visitor is not on EU and a regional twin exists (a
  // catalogue: `/tanks` for someone browsing NA).
  //
  // Temporary (307) on purpose: the destination follows the region cookie, so a
  // permanent redirect would let a browser pin a visitor to one region for good
  // after they switch.
  if (kind === "needs-region" || (kind === "served" && region !== Region.EU)) {
    const url = req.nextUrl.clone();
    url.pathname = localizePath(
      rest === "/" ? `/${region}` : `/${region}${rest}`,
      locale,
    );
    return perVisitorRedirect(url);
  }

  // Runs after the region redirect so a `.md` request is region-normalized
  // first, and the page the converter fetches back is the regional one.
  if (wantsMarkdown) {
    const canonical = euCanonicalPath(pageRest);
    if (canonical) {
      const target = prefixed ? localizePath(canonical, pathLocale) : canonical;
      // The `.md` is an address, so it is sent to the canonical one, permanent
      // like the `/en/` redirect above: this is a property of the URL. Asked
      // for through `Accept`, the address is not the reader's concern, so the
      // canonical page is converted in place.
      if (isMdSuffix) {
        const url = req.nextUrl.clone();
        url.pathname = `${target}.md`;
        return NextResponse.redirect(url, 308);
      }
      return markdownRewrite(req, target, false);
    }
    return markdownRewrite(req, pathname, isMdSuffix);
  }

  // A reader whose language is not the default asked for a bare URL. Move them
  // to the address that names it, so what they share, bookmark and get indexed
  // on is the page they are reading rather than its English twin. Temporary,
  // for the same reason as the region above: it follows a cookie.
  if (!prefixed && locale !== DEFAULT_LOCALE) {
    const url = req.nextUrl.clone();
    url.pathname = localizePath(rest, locale);
    return perVisitorRedirect(url);
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set(PATHNAME_HEADER, pathname);
  // Route handlers under `app/[locale]` read the segment from their own params.
  // This is for the ones that have no params to read: the OG images and the
  // Markdown converter.
  requestHeaders.set(LOCALE_HEADER, locale);

  // A tank addressed by its id goes to its readable slug, and the redirect is
  // made by a route handler rather than by the page: the six tank tabs are
  // `force-static`, and a static page is handed an empty `searchParams`, so the
  // page could not carry the query string over. It matters because these URLs
  // are what the World of Tanks mod links to, campaign tags and all, and a
  // redirect that drops them files every visit it sends as direct traffic.
  //
  // Same move as `?page=N` and `sitemap-3.xml` above: the address a reader uses
  // resolved onto the route that can actually serve it. The rewrite carries the
  // query untouched, and the handler reads the original path off the header
  // below rather than from parameters of its own, so nothing it needs can
  // collide with something the caller sent.
  // Every numeric URL, not only the ones carrying a query. This was scoped to
  // a query at first, on the grounds that the page's own redirect was already
  // right without one, and that leaving it in charge kept the 404 it draws for
  // an id no vehicle answers to, which a route handler cannot render.
  //
  // It was not right. The page's redirect is made while rendering a page that
  // is `force-static` with a half-hour `revalidate`, so whatever it answers is
  // written into the ISR cache and served to everyone who asks next: one
  // render that resolves nothing bakes a 404 in for thirty minutes, and the
  // CDN then holds THAT for four hours (`max-age=14400`). The handler below is
  // `force-dynamic` and resolves the id on every request, so it cannot be
  // poisoned that way. Measured on the live site: every tank addressed by id
  // answered 404 as `.md`, while the same address with any query at all, which
  // is what came through here, answered 200 on thirty tries out of thirty.
  //
  // It is the `.md` twin that made this reachable, because the Markdown route
  // re-fetches the page with the query it was asked at, so a bare `.md` fetches
  // a bare page. Those are the links the World of Tanks mod hands to ChatGPT
  // and Claude, and both were being handed a 404.
  //
  // The cost is the one named above and it is now paid everywhere rather than
  // only on a URL with a query: an id no vehicle answers to gets a bare 404
  // instead of the site's own page. That is the lesser half of the trade, and
  // it was already the behaviour for every address carrying one.
  const numericTank = NUMERIC_TANK.exec(rest);
  if (numericTank && looksLikeTankId(numericTank[1])) {
    const url = req.nextUrl.clone();
    url.pathname = "/api/internal/tank-id";
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  }

  const url = req.nextUrl.clone();
  // Always prefixed, including in the default language. This is the internal
  // address of the route (`app/[locale]/...`), not the public one: the reader's
  // URL is untouched, which is exactly what serves English at `/tanks` while the
  // page still lives under a locale segment. A `?page=` the section has a route
  // for rides into that address as a segment, for the reason above.
  const page = paginatedRoute(rest, req.nextUrl.searchParams);
  const target = page ?? (CHAT_CONVERSATION.test(rest) ? "/chat" : rest);
  url.pathname = target === "/" ? `/${locale}` : `/${locale}${target}`;
  const response = NextResponse.rewrite(url, {
    request: { headers: requestHeaders },
  });
  // Tell CDNs to cache HTML and markdown separately so an agent hitting
  // `Accept: text/markdown` never receives a cached HTML response.
  response.headers.set("Vary", "Accept");

  // NB: we deliberately do NOT sync the region or the locale cookie here. Both
  // are the user's *chosen* default, written only when they pick one (the region
  // selector and search dialog, the language menu), and a prefixed URL wins
  // locally anyway. Auto-writing them made merely opening a shared `/na/...`
  // link hijack the default region for a year, so a later bare path (`/`,
  // `/clans`) sent the user to the wrong one. A shared `/fr/...` link would do
  // exactly the same to the language.
  return response;
}

export const config = {
  matcher: [
    // Match all paths except Next internals + static assets.
    //
    // `models` is in there because a developer reading the vehicle geometry off
    // a local tree serves it out of `public/models`, and everything here is
    // prefixed with a language: the viewer asked for `/models/vehicles.json`,
    // was sent to `/fr/models/vehicles.json`, and got a 404. Nothing is served
    // from there in production, where the geometry is read from the mirror's
    // own CDN, so this costs the site nothing.
    "/((?!_next/static|_next/image|models/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
