import { numberFormat } from "@/lib/format";
import { playerModeName } from "@/components/game-name";
import type { Metadata } from "next";
import type { TranslateFunction } from "@onruntime/translations";
import { redirectLocalized } from "@/lib/redirect";

import { notFound } from "next/navigation";
import {
  DEFAULT_PLAYER_VIEW,
  PlayerMode,
  PlayerSection,
  isArchivedPlayerMode,
  type PlayerView,
  playerViewHref,
} from "@/components/players/detail/tabs";
import { PlayerProfile } from "@/components/players/detail/view";
import {
  archivedModeRecord,
  hasPlayedMode,
} from "@/components/players/detail/overview/mode-tank-view";
import { AccountLockedView } from "@/components/players/detail/account-locked";
import type { PlayerTournamentRecord } from "@/components/players/detail/tournaments/row";
import type { PlayerOnslaughtData } from "@/components/players/detail/onslaught";
import type { PlayerManeuversData } from "@/components/players/detail/maneuvers";
import type { PlayerSkirmishData } from "@/components/players/detail/overview/skirmish-tiers";
import type { PlayerBattlesPayload } from "@/components/players/detail/overview/battles";
import type { PlayerBattleEncounters } from "@unicum.gg/core/battles/met";
import type { PlayerModeEconomy } from "@unicum.gg/shared";
import { JsonLd } from "@/components/json-ld";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import PAGINATION from "@/constants/pagination";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";
import { breadcrumbSchema, personSchema } from "@/lib/schema-org";
import { styles } from "@/lib/styles";
import { settle, startEarly } from "@/lib/early-fetch";
import {
  PlayerTankLoadoutEmpty,
  PlayerTankLoadoutPanel,
} from "@/components/players/detail/tanks/loadout-panel";
import { unicum } from "@/services/sdk";
import { UnicumError } from "@unicum.gg/sdk";
import {
  SessionGranularity,
  type PlayerAchievements,
  type PlayerDetailData,
  type PlayerSession,
  type PlayerTankRecord,
  DEFAULT_TANK_BATTLE_MODE,
  type PlayerTanksColumnsPayload,
  type StoredPlayerLoadout,
} from "@unicum.gg/shared";
import { type Region, isRegion } from "@unicum.gg/wargaming";
import { measuredRender } from "@/services/perf";
import { withDictionaries } from "@/components/dictionaries";
import { isStillLoading, throwStillLoading } from "@/lib/still-loading";

const PCT_FORMAT = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
} as const;
const INT_FORMAT = { maximumFractionDigits: 0 } as const;

// The profiles Google is shown (see `googleNoIndex` in `playerMetadata`).
const GOOGLE_MIN_BATTLES = 1000;
const GOOGLE_MAX_IDLE_MS = 365 * 24 * 60 * 60 * 1000;

// The page consumes its own public API through the SDK: one metric-agnostic
// payload (liftDrag + ratingHistory carry all three metrics), the same
// `GET /{region}/players/{nickname}` the client refetches on LiveSync. The
// endpoint owns the stale-while-revalidate flow (cached data immediately; a cold
// cache resolves the account on WG, fetches live and records a snapshot). Next
// executes identical calls once per render pass (see `services/sdk/loopback`),
// so generateMetadata and the
// page body share a single request.
type LockedAccount = { locked: true; nickname: string };
/** The owner removed this profile from the site (the endpoint's 410). */
type RemovedProfile = { removed: true; nickname: string };

async function loadDetail(
  region: Region,
  nickname: string,
): Promise<PlayerDetailData | LockedAccount | RemovedProfile | null> {
  try {
    const detail = await unicum.region(region).players(nickname).detail();
    // A nickname that collides with a sibling route under
    // `/api/{region}/players/` resolves to THAT endpoint rather than to this
    // account, and those answer 200 with a payload of their own shape, so
    // neither status guard below ever fires. `/eu/players/top` therefore
    // rendered on a leaderboard payload until something read `player.nickname`
    // off `undefined`, and the page answered 500 where it owed a 404 (measured
    // 2026-10-24 on `top`, `compare`, `search`, `distribution` and
    // `activity`). Judged on the shape rather than against a list of reserved
    // names, so a sibling added later is covered without touching this file,
    // and a 404 is the honest answer either way: an account really called
    // `top` is unreachable at this address whatever we do here.
    const shaped = detail as unknown as PlayerDetailData;
    if (typeof shaped?.player?.accountId !== "number") return null;
    return shaped;
  } catch (error) {
    // 400 as well as 404. A colliding sibling that needs query params of its
    // own answers 400 rather than 200, so the shape guard above never runs and
    // the status is the only signal left: `/api/{region}/players/compare` says
    // `missing_names`, and `/eu/players/compare` 500ed on it (measured
    // 2026-10-24, after the shape guard had already fixed the seven siblings
    // that answer 200). Deliberately NOT every 4xx: this handler's own 403 is
    // the locked account below, and its 502/503 are transient, so widening the
    // rule would CACHE a 404 over a cold start or an upstream blip for the
    // page's whole 24h window.
    if (
      error instanceof UnicumError &&
      (error.status === 404 || error.status === 400)
    ) {
      return null;
    }
    // The endpoint answers 403 "account_locked" when WG resolves the nickname
    // but has locked the account (its data is gone from the API).
    if (error instanceof UnicumError && error.status === 403) {
      const body = error.body as { error?: string; nickname?: string } | null;
      if (body?.error === "account_locked") {
        return { locked: true, nickname: body.nickname ?? nickname };
      }
    }
    // 410 "profile_removed": the name is real and its owner took the profile
    // off the site. Not a 404, so the page can say so rather than "not found".
    if (error instanceof UnicumError && error.status === 410) {
      const body = error.body as { nickname?: string } | null;
      return { removed: true, nickname: body?.nickname ?? nickname };
    }
    // Not a failure: the endpoint is assembling this entity and asked us to
    // come back (see `lib/still-loading`). Marked rather than rendered, since
    // this page is `force-static` and a placeholder would be the ISR entry
    // everyone reads for the rest of the window.
    if (isStillLoading(error)) throwStillLoading(error);
    throw error;
  }
}

// ISR, not dynamic (mirrors the clan/tank pages): the whole rendered profile is
// cached, so a navigation serves prerendered HTML instead of re-running the
// heavy player-view render each time (measured 1.5-3s/nav while force-dynamic,
// vs ~18ms edge-cached — the render was the machine's #1 CPU cost). Everything
// that used to force dynamic rendering is now client-side: the metric is read
// from the cookie (the payload is metric-agnostic), the section/mode nav lives
// in the URL (tabs-view reads it), and the "last battle N ago" reference time is
// taken client-side. So this page reads no cookies/searchParams/Date.now() and
// stays static. Live data still hot-swaps via the player SSE (LiveSync), and
// per-page-hit refreshes are enqueued by the endpoint. On-demand generation (no
// generateStaticParams); the SDK loopback covers any build-time prerender.
export const dynamic = "force-static";
// 24h, not 30 min. Cloudflare honors the origin `s-maxage` (verified: pages
// expire at their own s-maxage), so a short window meant every first hit per
// entity per 30 min paid a full origin regen (measured 0.7-11s) while the huge
// entity space kept CF cache coverage thin. A day-long window keeps a visited
// profile a CF HIT (~55ms) far longer, so regens are rare. Freshness is not lost
// to the long cache: `PlayerProfile` refetches the live payload on mount
// (`revalidateOnMount`) and LiveSync patches ticks, so the visible stats are
// current even when the cached HTML shell is up to a day old (which only the OG
// image and title lag by, and that is fine for a stats tracker's SEO).
export const revalidate = 86400; // 24h

/** Wording for the view being rendered, so each mode is a page of its own
 * rather than nine copies of the same title. */
function viewCopy(
  view: PlayerView,
  name: string,
  regionLabel: string,
  battles: string,
  winrate: string,
  rating: string,
  medals: string,
  t: TranslateFunction,
  mode: string,
): { title: string; description: string } {
  // Which block of `app/players/detail/page` this view reads, and the values it
  // needs. The mode name is the game's own, looked up by the caller.
  const values = { name, region: regionLabel, battles, winrate, rating, medals, mode };
  const block =
    view.section === PlayerSection.Tanks
      ? "tanks"
      : view.section === PlayerSection.Achievements
        ? "achievements"
        : view.section === PlayerSection.Tournaments
          ? "tournaments"
          : view.section === PlayerSection.Battles
            ? "battles"
            : view.section === PlayerSection.Value
              ? "value"
              : view.mode !== PlayerMode.Overall
                ? "mode"
                : "overview";
  return {
    title: t(`${block}.title`, values),
    description: t(`${block}.description`, values),
  };
}

export async function playerMetadata(
  region: string,
  nickname: string,
  view: PlayerView,
  locale: string,
): Promise<Metadata> {
  if (!isRegion(region)) return {};
  const decoded = decodeURIComponent(nickname);
  const regionLabel = region.toUpperCase();
  const { t } = await getTranslation("app/players/detail/page", locale);
  const { t: tGame } = await getTranslation("game/vocabulary", locale);
  const result = await loadDetail(region, decoded).catch(() => null);

  if (result && "removed" in result) {
    return constructMetadata({
      locale,
      title: t("removed.title", { name: result.nickname, region: regionLabel }),
      description: t("removed.description", {
        name: result.nickname,
        region: regionLabel,
      }),
      ogImage: `/api/og/${region}/players/${encodeURIComponent(decoded)}`,
      canonical: playerViewHref(ROUTES.PLAYER(region, decoded), view),
      googleNoIndex: true,
    });
  }

  if (result && "locked" in result) {
    return constructMetadata({
    locale,
      title: t("locked.title", { name: result.nickname, region: regionLabel }),
      description: t("locked.description", {
        name: result.nickname,
        region: regionLabel,
      }),
      ogImage: `/api/og/${region}/players/${encodeURIComponent(decoded)}`,
      canonical: playerViewHref(ROUTES.PLAYER(region, decoded), view),
      googleNoIndex: true,
    });
  }

  const detail = result;
  const displayName = detail?.player.nickname ?? decoded;

  if (!detail || detail.current.battles === 0) {
    return constructMetadata({
    locale,
      title: t("empty.title", { name: displayName, region: regionLabel }),
      description: t("empty.description", {
        name: displayName,
        region: regionLabel,
      }),
      ogImage: `/api/og/${region}/players/${encodeURIComponent(decoded)}`,
      canonical: playerViewHref(ROUTES.PLAYER(region, decoded), view),
      googleNoIndex: true,
    });
  }

  // The medal cabinet is kept out of the index. Not because it is a tab (Value
  // is indexed, and Tanks too outside Google) but because of what is
  // actually on it: ~126 of the player's own counts against 510 catalogue
  // entries whose names, descriptions and conditions are byte-identical on
  // every player's page. Indexed across 2M profiles that is ~250 KB of the
  // same Wargaming boilerplate repeated two million times, competing for crawl
  // budget with the pages that do rank, and answering a query nobody types
  // (people search the nickname, which the profile already serves).
  //
  // `constructMetadata` pairs noindex with nofollow. That costs nothing here:
  // every link on this page (the tab nav, the clan, the Twitch profile) also
  // sits on the profile itself, which is indexed and followed, so no link is
  // stranded by not being crawled from this one.
  //
  // The Battles tab likewise when it holds none: most accounts have never had
  // a battle shared, and their tab is an offer to install the mod, the same
  // across two million profiles.
  //
  // Any mode tab likewise when the account never played the mode: the nav
  // no longer offers it, but the segment still resolves for a shared link, and
  // its body is the same empty line across two million profiles. Same check
  // the nav uses (`hasPlayedMode`), so a tab that exists is a page indexed.
  const noIndex =
    view.section === PlayerSection.Achievements ||
    (view.section === PlayerSection.Battles && !detail.battleCount) ||
    (view.section === PlayerSection.Overview &&
      !hasPlayedMode(detail, view.mode));

  // Google alone is kept off the profiles with too little on them, and off the
  // Tanks tab of every profile (see `googleNoIndex`). Bing and the AI crawlers
  // read none of it and keep every page.
  //
  // The floor was measured on the three regions on 2026-11-26: 1,000 battles
  // and a battle inside the last year keeps ~1.35M of the ~2.97M accounts
  // (EU 1.15M of 2.34M, NA 109K of 359K, Asia 93K of 267K). Below it a profile
  // is a handful of numbers on the same template as every other, which is what
  // Google had read the whole site as: five pages indexed of 185K it knew.
  //
  // The Tanks tab is the profile's vehicle list a second time, and the
  // per-vehicle records under it follow it (their own page sets the same flag).
  const lastBattleAt = detail.player.lastBattleAt
    ? new Date(detail.player.lastBattleAt).getTime()
    : 0;
  const googleNoIndex =
    view.section === PlayerSection.Tanks ||
    detail.current.battles < GOOGLE_MIN_BATTLES ||
    Date.now() - lastBattleAt > GOOGLE_MAX_IDLE_MS;

  const { current } = detail;
  const copy = viewCopy(
    view,
    displayName,
    regionLabel,
    numberFormat(locale, INT_FORMAT).format(current.battles),
    numberFormat(locale, PCT_FORMAT).format((current.wins / current.battles) * 100),
    numberFormat(locale, INT_FORMAT).format(current.wtr ?? current.globalRating),
    numberFormat(locale, INT_FORMAT).format(detail.achievementCount),
    t,
    playerModeName(view.mode, tGame),
  );
  return constructMetadata({
    locale,
    title: copy.title,
    description: copy.description,
    ogImage: `/api/og/${region}/players/${encodeURIComponent(decoded)}`,
    canonical: playerViewHref(ROUTES.PLAYER(region, decoded), view),
    googleIndexDefaultLocaleOnly: true,
    googleNoIndex,
    noIndex,
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; region: string; nickname: string }>;
}): Promise<Metadata> {
  const { locale, region, nickname } = await params;
  return playerMetadata(region, nickname, DEFAULT_PLAYER_VIEW, locale);
}

async function PlayerPage({
  params,
}: {
  params: Promise<{ locale: string; region: string; nickname: string }>;
}) {
  const { locale, region, nickname } = await params;
  if (!isRegion(region)) notFound();
  return renderPlayerPage(
    region,
    decodeURIComponent(nickname),
    DEFAULT_PLAYER_VIEW,
    locale,
  );
}

// Render the profile inline (blocking on `loadDetail`) rather than streaming it
// behind a Suspense skeleton: force-static prerenders the whole page, so the
// real stats land in the cached HTML. That keeps the `.md` twin and non-JS
// crawlers complete (a Suspense boundary would leave only the skeleton in
// `#page-content`, with the stats streamed into a hidden node only JS swaps in).
// `view` comes from the route segment, so only that view renders and its
// metadata match what is on screen.
export function renderPlayerPage(
  region: Region,
  decoded: string,
  view: PlayerView,
  locale: string,
  /** A vehicle slug, when the URL names one: `/players/Animal/tanks/is-7`
   * opens the Tanks view with that record beside the table. */
  tankSlug?: string,
) {
  return (
    <PlayerProfileServer
      region={region}
      decoded={decoded}
      view={view}
      locale={locale}
      tankSlug={tankSlug}
    />
  );
}

/** The data-dependent half of the page. Its `loadDetail` await blocks the render
 * so the static prerender captures the full profile (see the note above). */
type PlayerProfileProps = {
  region: Region;
  decoded: string;
  view: PlayerView;
  /** Carried down only to keep the canonical-nickname redirect in the
   * reader's language: a bare path would leave the proxy to guess it back. */
  locale: string;
  tankSlug?: string;
};

/**
 * The profile, measured.
 *
 * Wrapped here rather than at the page's export, for the reason the clan page
 * gives: `withDictionaries` returns the page as a child, and a child renders
 * after its parent has resolved, so a trace opened at the export would close
 * before this component had made a call. The view's segment and the vehicle are
 * in the label, since each is a route of its own and the point of measuring is
 * to see which one costs what.
 */
async function PlayerProfileServer(props: PlayerProfileProps) {
  const parts = ["/{region}/players/{nickname}"];
  if (props.tankSlug) {
    // The vehicle lives UNDER the Tanks section, whose own segment is `tanks`,
    // so pushing both spelled `tanks/tanks/{slug}` in every trace of the
    // busiest route on the site. Any segment other than that one is a view
    // below the vehicle and still belongs in the label.
    parts.push("tanks/{slug}");
    if (props.view.segment && props.view.segment !== "tanks") {
      parts.push(props.view.segment);
    }
  } else if (props.view.segment) {
    parts.push(props.view.segment);
  }
  return measuredRender(parts.join("/"), () => playerProfileBody(props));
}

async function playerProfileBody({
  region,
  decoded,
  view,
  locale,
  tankSlug,
}: PlayerProfileProps) {
  const { section, mode } = view;
  // The battles shared through the mod, under the two views that draw them:
  // the overview's last ten, and the Battles tab's first page at the size it
  // opens on. Started before the detail rather than after it: the two are
  // independent, so the render waits for the slower of them instead of their
  // sum. Without it the panel only existed after hydration plus its own round
  // trip, and popped in half a second late. Caught like the tournaments below,
  // for the same reason (this endpoint resolves the nickname against our own
  // table); a failure leaves the panel to fetch on its own.
  const battlesQuery =
    section === PlayerSection.Overview && mode === PlayerMode.Overall
      ? { language: locale }
      : section === PlayerSection.Battles
        ? {
            language: locale,
            limit: PAGINATION.SIZE.FEED,
            // With the filters' choices, so they render with the list
            // rather than arriving after it and pushing it down.
            facets: "true" as const,
          }
        : null;
  const battlesPromise: Promise<PlayerBattlesPayload | null> = battlesQuery
    ? unicum
        .region(region)
        .players(decoded)
        .battles(battlesQuery)
        .then((r) => r as unknown as PlayerBattlesPayload)
        .catch(() => null)
    : Promise.resolve(null);
  // Who the player meets in those battles, drawn under the Battles tab's list.
  // Started alongside it for the same reason: fetched after hydration, the two
  // panels popped in late under a list that was already there.
  const encountersPromise: Promise<PlayerBattleEncounters | null> =
    section === PlayerSection.Battles
      ? unicum
          .region(region)
          .players(decoded)
          .battlesPlayers()
          .then((r) => r as unknown as PlayerBattleEncounters)
          .catch(() => null)
      : Promise.resolve(null);
  // What each mode paid the player, the panel between those two. Same reason.
  const economyPromise: Promise<PlayerModeEconomy | null> =
    section === PlayerSection.Battles
      ? unicum
          .region(region)
          .players(decoded)
          .battlesEconomy()
          .then((r) => r as unknown as PlayerModeEconomy)
          .catch(() => null)
      : Promise.resolve(null);
  // The section's and the mode's own calls, started HERE rather than under the
  // detail below. None of them reads it, so awaited in turn beneath it the
  // render pays their SUM, which is exactly what moving the battles above this
  // line was for. Measured on a vehicle record before this moved: the detail
  // (125ms), the garage (657ms) and the loadout (239ms) one after another,
  // 1,021ms of calls under a 1,027ms render, each waiting on the one before it.
  //
  // Started before the guards that can end the render (a locked account, a 404,
  // the canonical-nickname redirect), which is the trade the battles already
  // make: those paths waste the call, and every link on the site names the
  // canonical nickname, so they are the rare ones. What a guard must never do
  // is strand a rejection with nobody listening, so a call whose failure is
  // still a failure is held by `startEarly` and judged at its own await below,
  // while one that answers `null` on a failure needs none of that. See
  // `lib/early-fetch`.
  //
  // The per-tank list is ~92% of the former detail payload but only the Tanks
  // section renders it, so it lives on its own endpoint and is fetched on
  // demand. Server-render it only for a `?section=tanks` deep-link (SEO /
  // crawlers); with the static section default it is normally null, so the
  // client loads it lazily when the section is first opened.
  const tanksPromise =
    section === PlayerSection.Tanks
      ? startEarly(
          unicum
            .region(region)
            .players(decoded)
            // The mode the tab opens on, so the server renders the table the
            // client is about to want rather than one it would immediately
            // refetch. There is no overall view; see `DEFAULT_TANK_BATTLE_MODE`.
            .tanks({ mode: DEFAULT_TANK_BATTLE_MODE }),
        )
      : null;
  // Same treatment for the medal cabinet: server-rendered when the visitor
  // landed straight on `/achievements`, so a crawler (and the first paint) get
  // the grid rather than a placeholder. Null on every other section, and the
  // client fetches it when the tab is first opened.
  const achievementsPromise =
    section === PlayerSection.Achievements
      ? startEarly(unicum.region(region).players(decoded).achievements(locale))
      : null;
  // Same treatment for the tournament record: server-rendered on a direct
  // landing so a crawler and the `.md` twin read the table rather than its
  // skeleton.
  //
  // Caught rather than awaited bare, because the endpoint DOES 404: it resolves
  // the nickname against our own players table, while the profile around it
  // resolves live through Wargaming, so a player renamed since our last refresh
  // has a working page and no row under that name. Letting that throw took the
  // whole profile down over a tab. An absent record is a good answer anyway
  // (most accounts have never entered one) and the browser re-fetches on mount.
  const tournamentsPromise: Promise<PlayerTournamentRecord | null> =
    section === PlayerSection.Tournaments
      ? unicum
          .region(region)
          .players(decoded)
          .tournaments()
          .then((r) => r as unknown as PlayerTournamentRecord)
          .catch(() => null)
      : Promise.resolve(null);
  // Same again for the Onslaught record, and it is a MODE rather than a
  // section, so it keys off the mode row instead. Caught for the same reason as
  // the tournaments above.
  const onslaughtPromise: Promise<PlayerOnslaughtData | null> =
    mode === PlayerMode.Onslaught
      ? unicum
          .region(region)
          .players(decoded)
          .onslaught()
          .then((r) => r as unknown as PlayerOnslaughtData)
          .catch(() => null)
      : Promise.resolve(null);
  // Same again for the Maneuvers record, and caught for the same reason.
  const maneuversPromise: Promise<PlayerManeuversData | null> =
    mode === PlayerMode.Maneuvers
      ? unicum
          .region(region)
          .players(decoded)
          .maneuvers()
          .then((r) => r as unknown as PlayerManeuversData)
          .catch(() => null)
      : Promise.resolve(null);
  // And for the Skirmishes by tier, caught for the same reason.
  const skirmishPromise: Promise<PlayerSkirmishData | null> =
    mode === PlayerMode.Skirmish
      ? unicum
          .region(region)
          .players(decoded)
          .skirmish()
          .catch(() => null)
      : Promise.resolve(null);
  // Same treatment again for the sessions list: server-rendered on a direct
  // landing so a crawler and the `.md` twin read the table rather than its
  // skeleton, and only in the bucket size the tab opens on.
  const sessionsPromise =
    section === PlayerSection.Sessions
      ? startEarly(
          unicum
            .region(region)
            .players(decoded)
            .sessions(SessionGranularity.Daily),
        )
      : null;
  // The open vehicle record, rendered on the server like the list beside it: it
  // is the subject of its own URL, so it belongs in the HTML a crawler and the
  // `.md` twin read, not in a fetch after hydration. `buildSafe` is not wanted
  // here: a slug the player has never played is a 404, not an empty shell, and
  // that verdict is passed at the await below rather than in this line.
  const tankDetailPromise = tankSlug
    ? startEarly(unicum.region(region).players(decoded).tank(tankSlug, locale))
    : null;
  // How this player set the open vehicle up, drawn under its record. Its own
  // endpoint rather than a field of the record above, because it comes from a
  // different source entirely: Wargaming publishes none of this, so what is
  // here was sent by that player's own client running the unicum.gg mod. Most
  // players have no loadout and never will, which is why a failure is caught
  // and answered with nothing rather than taken to mean the page is broken.
  //
  // The panel is built HERE, on the server, and handed down through the client
  // tree as a node: it names equipment and crew perks out of `game/equipment`
  // and `game/crew-perks`, the two catalogues that are stripped before the
  // dictionaries cross the wire (`SERVER_ONLY_NAMESPACES`).
  const loadoutPromise: Promise<StoredPlayerLoadout | null> = tankSlug
    ? unicum
        .region(region)
        .players(decoded)
        .tankLoadout(tankSlug)
        .then((r) => (r.loadout as unknown as StoredPlayerLoadout) ?? null)
        .catch(() => null)
    : Promise.resolve(null);

  const detail = await loadDetail(region, decoded);
  if (detail && "removed" in detail) {
    return <AccountLockedView
        nickname={detail.nickname}
        region={region}
        locale={locale}
        removed
      />;
  }
  if (detail && "locked" in detail) {
    return <AccountLockedView
        nickname={detail.nickname}
        region={region}
        locale={locale}
      />;
  }
  if (!detail) notFound();

  // A mode nobody can play any more only has a page where the account has a
  // record in it. The nav already hides the tab, but the SEGMENT resolves for
  // anyone, and this route is `force-static` with a 24h revalidate, a canonical
  // and 36 hreflang alternates: ungated, that is five indexable pages per
  // player across millions of profiles whose whole body is "no data yet", each
  // one holding a slot in the ISR cache this project has already filled once.
  // `loadMapTab` turns a tab its map has nothing for into a redirect for the
  // same reason; here the profile itself is the honest destination.
  if (
    isArchivedPlayerMode(view.mode) &&
    archivedModeRecord(detail, view.mode) === null
  ) {
    redirectLocalized(ROUTES.PLAYER(region, detail.player.nickname), locale);
  }

  // Send the visitor to the nickname this account actually goes by. Two cases
  // land here: a different casing (the lookup is case-insensitive, so
  // `/players/animal` resolves but would otherwise sit at its own URL), and a
  // nickname the player has since dropped (the endpoint resolves those through
  // the rename history instead of 404ing).
  //
  // Temporary on purpose. A freed nickname can be claimed by somebody else, and
  // a permanent redirect would be cached by browsers long after that happened,
  // stranding the new owner behind the old one's profile.
  if (detail.player.nickname !== decoded) {
    redirectLocalized(
      playerViewHref(ROUTES.PLAYER(region, detail.player.nickname), view),
      locale,
    );
  }

  // What those calls answered. They have been in flight since above the guards,
  // so each of these is the wait that is left rather than the whole of it.
  const initialTanks: PlayerTanksColumnsPayload | null = tanksPromise
    ? (settle(await tanksPromise) as unknown as PlayerTanksColumnsPayload)
    : null;
  const initialAchievements: PlayerAchievements | null = achievementsPromise
    ? (settle(await achievementsPromise) as unknown as PlayerAchievements)
    : null;
  const initialTournaments = await tournamentsPromise;
  const initialOnslaught = await onslaughtPromise;
  const initialManeuvers = await maneuversPromise;
  const initialSkirmish = await skirmishPromise;
  const initialSessions: PlayerSession[] | null = sessionsPromise
    ? (settle(await sessionsPromise).sessions as unknown as PlayerSession[])
    : null;
  // A slug the player has never played is a 404, and this is where that is
  // decided: the call was started above the guards, so `startEarly` held its
  // failure instead of throwing it at a render that may already have ended.
  let tankDetail: PlayerTankRecord | null = null;
  if (tankDetailPromise) {
    const held = await tankDetailPromise;
    try {
      tankDetail = settle(held) as unknown as PlayerTankRecord;
    } catch (err) {
      if (err instanceof UnicumError && err.status === 404) notFound();
      throw err;
    }
  }
  const loadout = await loadoutPromise;

  // The panel names everything on the server (the catalogues that do it never
  // cross the wire) and hands finished text to the client boxes that draw it.
  // With no setup to show, the section still renders and says where the filled
  // version comes from, rather than vanishing and leaving the vehicle looking
  // like it carries nothing.
  const loadoutPanel = !tankSlug ? null : loadout ? (
    <PlayerTankLoadoutPanel loadout={loadout} region={region} locale={locale} />
  ) : (
    <PlayerTankLoadoutEmpty locale={locale} />
  );

  const initialBattles = await battlesPromise;
  const initialEncounters = await encountersPromise;
  const initialEconomy = await economyPromise;

  const { current, clanHistory } = detail;
  const displayName = detail.player.nickname;

  const regionLabel = region.toUpperCase();
  const winrate =
    current.battles > 0 ? (current.wins / current.battles) * 100 : 0;
  const playerDescription =
    current.battles > 0
      ? `${displayName} (${regionLabel}) World of Tanks player stats: ${numberFormat(locale, INT_FORMAT).format(current.battles)} battles, ${numberFormat(locale, PCT_FORMAT).format(winrate)}% winrate, WN8 and WNX ratings, tank-by-tank breakdown and clan history.`
      : `${displayName} (${regionLabel}) World of Tanks player stats: WN8, WNX ratings, winrate, tank-by-tank breakdown and full clan history.`;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
      <JsonLd
        data={personSchema({
          nickname: displayName,
          region: regionLabel,
          url: `${APP.URL}${ROUTES.PLAYER(region, displayName)}`,
          description: playerDescription,
          clanName: clanHistory.currentStint?.clan.name ?? null,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: APP.NAME, url: `${APP.URL}${ROUTES.HOME(region)}` },
          { name: "Players", url: `${APP.URL}${ROUTES.PLAYERS(region)}` },
          {
            name: displayName,
            url: `${APP.URL}${ROUTES.PLAYER(region, displayName)}`,
          },
        ])}
      />
      <PlayerProfile
        region={region}
        nickname={displayName}
        basePath={ROUTES.PLAYER(region, displayName)}
        activeSection={section}
        activeMode={mode}
        initialData={detail}
        initialTanks={initialTanks}
        tankDetail={tankDetail}
        tankLoadout={loadoutPanel}
        initialSessions={initialSessions}
        initialAchievements={initialAchievements}
        initialTournaments={initialTournaments}
        initialOnslaught={initialOnslaught}
        initialManeuvers={initialManeuvers}
        initialSkirmish={initialSkirmish}
        initialBattles={initialBattles}
        initialEncounters={initialEncounters}
        initialEconomy={initialEconomy}
      />
      {/* Fills the leftover height on short tabs (e.g. Value) so the side
          borders run down to the footer instead of stopping at the last panel,
          mirroring the footer's own bordered spacer. Collapses to 0 when the
          content already fills the viewport. */}
      <div aria-hidden className={`flex-1 ${styles.borderX}`} />
    </div>
  );
}

export default withDictionaries(
  "[locale]/(site)/[region]/players/[nickname]",
  PlayerPage,
);
