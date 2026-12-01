import { ASSETS_BRANCH_CT, iconUrl } from "./assets-mirror";
import { Region } from "./region";

// Per-region wgcdn portal hosts. EU and NA follow `<region>-wotp`; ASIA is
// served from Singapore via `sg-wotp`. All three host the same assets.
//
// China is NOT on wgcdn: it serves the identical bundle from a static host of
// its own, `static-cdn.wotgame.cn`, at the same paths.
//
// It was `wotgame.cn` until 2026-12-01, on a check that only ever covered the
// `wotp_static` tree (the mastery badge at 9979 B, the hangar backdrop at
// 176457 B), which that host really does serve. The `dcont` tree does not
// follow it: every vehicle icon and render 404s on `wotgame.cn` and answers
// on `static-cdn` (`ch02_type62_icon.svg` 612 B, its render 270313 B, against
// a 41 KB error page on the bare domain). One host serves both trees and the
// bare domain serves one, so this is the one to point at. Found by reading
// the realm's own tankopedia, which is the check that should have been run
// the first time: the page names the host it loads from.
//
// `cn-wotp.wgcdn.co` must not be used despite resolving: wgcdn answers DNS for
// any subdomain, and that one accepts no connection at all.
const HOST: Record<Region, string> = {
  [Region.EU]: "eu-wotp.wgcdn.co",
  [Region.NA]: "na-wotp.wgcdn.co",
  [Region.ASIA]: "sg-wotp.wgcdn.co",
  [Region.CN]: "static-cdn.wotgame.cn",
  // Russia is NOT served by its own portal either, and unlike China that is not
  // a free win: Lesta's portal really does serve its assets from `tanki.su`,
  // but under a tree of its own (`/static/5.146.1_b77db1/common/img/...`), so
  // every path this file builds 404s there, measured on 2026-11-08 for the
  // mastery badges, the tankopedia icons and the hangar backdrop alike. There
  // is no Lesta host carrying the `wotp_static`/`dcont` tree, and certificate
  // transparency on `tanki.su` and `lesta.ru` turns up no asset host at all.
  // The art is the same game's, so EU's CDN is where it is read from. Revisit
  // if Lesta ever publishes an equivalent tree, or if these images turn out to
  // be unreachable from Russia itself, which is not something we can measure
  // from here.
  [Region.RU]: "eu-wotp.wgcdn.co",
};

export function wgCdnHost(region: Region): string {
  return HOST[region];
}

/**
 * Contour icon for a vehicle Wargaming's CDN does not serve.
 *
 * The public CDN only carries released vehicles, so a Common Test tank 404s
 * there. The client ships its own, and the assets mirror publishes them from
 * the test build. Keyed `<nation>-<tag>.png`, the client's own naming.
 */
export function mirrorContourIconUrl(nation: string, tag: string): string {
  return iconUrl(`vehicle/contour/${nation}-${tag}.png`, ASSETS_BRANCH_CT);
}

/** An event vehicle's contour icon, which WG's CDN does not publish. The client
 * files what an event pack adds under `.extend`. */
export function eventContourIconUrl(nation: string, tag: string): string {
  return iconUrl(`vehicle/contour/${nation}-${tag}.extend.png`);
}

export function tankIconUrl(region: Region, tag: string): string {
  const slug = tag.toLowerCase();
  return `https://${HOST[region]}/dcont/tankopedia_images/${slug}/${slug}_icon.svg`;
}

// Per-type generic silhouettes WG ships in the tankopedia static bundle.
// Used as a fallback when the per-tank `_icon.svg` 404s (rare: some
// removed/event tanks don't have a dedicated icon published).
const STATIC_VERSION = "6.15.1_aca52e";
const STATIC_DEFAULT_SLUG: Record<string, string> = {
  heavyTank: "heavy",
  mediumTank: "medium",
  lightTank: "light",
  "AT-SPG": "at-spg",
  SPG: "spg",
};

export function defaultTankIconUrl(region: Region, type: string): string {
  const slug = STATIC_DEFAULT_SLUG[type];
  if (!slug) return tankIconUrl(region, "");
  return `https://${HOST[region]}/static/${STATIC_VERSION}/wotp_static/img/tankopedia_new/frontend/scss/tankopedia-detail/img/tanks/default_${slug}_icon.svg`;
}

export function masteryBadgeUrl(region: Region, mark: number): string {
  return `https://${HOST[region]}/dcont/wot/current/achievement/big/markOfMastery${mark}.png`;
}

// The portal's shared "common component icons" bundle (nation flags, rank
// badges, filter strips). `latest` survives client version bumps; the filter
// sprites only exist under a pinned build, hence the version parameter.
function iconsImgBase(region: Region, version: string): string {
  return `https://${HOST[region]}/static/${version}/wotp_static/img/core/frontend/scss/common/components/icons/img`;
}

// Nation flag, flat 29x18 filter strip. Served from the pinned static bundle.
export function nationFilterFlagUrl(region: Region, nation: string): string {
  return `${iconsImgBase(region, STATIC_VERSION)}/filter-${nation}.png`;
}

// Nation flag, larger waving emblem used on the tank hero.
export function nationWavingFlagUrl(region: Region, nation: string): string {
  return `${iconsImgBase(region, "latest")}/flags/${nation}_small.png`;
}

// A file in the portal icon bundle under `latest` (e.g. the rank_0x mastery
// badges the tanks tables show).
export function portalIconUrl(region: Region, file: string): string {
  return `${iconsImgBase(region, "latest")}/${file}`;
}

// The tankopedia hangar-floor backdrop. `jpg` for Satori (no WebP decode),
// `webp` for the browser hero.
export function hangarBgUrl(region: Region, ext: "jpg" | "webp" = "jpg"): string {
  return `https://${HOST[region]}/static/latest/wotp_static/img/tankopedia_new/frontend/scss/tankopedia-detail/img/hangar-bg.${ext}`;
}

// The high-res tankopedia vehicle render (1920x900), keyed by tag.
export function tankopediaImageUrl(region: Region, tag: string): string {
  const slug = tag.toLowerCase();
  return `https://${HOST[region]}/dcont/tankopedia_images/${slug}/${slug}_image.png`;
}

// WG's "vehicle under a tarp" placeholder render (1920x900), shown for tanks
// with no published tankopedia image. This is WG's own default, the
// `TANKOPEDIA_DEFAULT_IMAGES_URLS.images.original` its tankopedia falls back to.
export function defaultVehicleRenderUrl(region: Region): string {
  return `https://${HOST[region]}/static/${STATIC_VERSION}/wotp_static/img/tankopedia_new/frontend/scss/tankopedia-detail/img/tanks/default_image.png`;
}

// Tankopedia crew assets (portraits + role badges), from the same
// `tankopedia-detail` static bundle under `latest`.
function crewImgBase(region: Region): string {
  return `https://${HOST[region]}/static/latest/wotp_static/img/tankopedia_new/frontend/scss/tankopedia-detail/img/crew`;
}

// A crew member's nation portrait: one of six face variants per slot position.
export function crewFaceUrl(
  region: Region,
  nation: string,
  index: number,
): string {
  return `${crewImgBase(region)}/${nation}-face-${(index % 6) + 1}.png`;
}

// The role badge (commander, gunner, ...) overlaid on the crew portrait.
export function crewRoleBadgeUrl(region: Region, role: string): string {
  return `${crewImgBase(region)}/${role}.webp`;
}

// The home hero's promo video/poster bundle, pinned to the build these assets
// shipped in (they are not published under `latest`).
const PROMO_VERSION = "6.10.0_4edfb4";
export function promoVideoAssetUrl(region: Region, file: string): string {
  return `https://${HOST[region]}/static/${PROMO_VERSION}/wotp_static/img/core/frontend/scss/common/blocks/video-bg/img/${file}`;
}
