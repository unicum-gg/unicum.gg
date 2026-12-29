export enum Region {
  EU = "eu",
  NA = "na",
  ASIA = "asia",
  /**
   * Mainland China, operated by a 360 joint venture rather than by Wargaming
   * itself. The API is a standard WG one (same envelope, same fields: an
   * `account/info` answer carries the exact same 311 keys as EU), but its
   * application_ids live in a separate space and no developer room issues
   * them, so we hold no key for it. Declared here because the SDK knows how to
   * address the realm; whether we SERVE it is `REGIONS` below.
   */
  CN = "cn",
  /**
   * Russia and Belarus, operated by **Lesta** rather than by Wargaming, who
   * left the territory in April 2022 and handed the local business over. The
   * game is «Мир танков» there, the API answers on `api.tanki.su`
   * (`api.worldoftanks.ru` 301s onto it) and `application_id=demo` is
   * explicitly disabled, so nothing is readable through the documented API
   * without a key Lesta issues by whitelist. The game portal underneath is the
   * same software as Wargaming's and takes no `application_id` at all, which
   * is what this realm is addressable through today.
   */
  RU = "ru",
}

/**
 * The regions we actually serve, which is deliberately NOT every member of
 * `Region`. It gates `isRegion`, so it decides which `/{region}/...` URLs
 * resolve and which regions every cron loops over.
 *
 * `ServedRegion` is its type: our own API client takes that rather than
 * `Region`, so a caller cannot ask it for a realm the API answers 404 on.
 *
 * Being in this list no longer means a region is fed like the others: it means
 * its URLs resolve. WHAT it serves is `REGION_CAPABILITIES` in
 * `@unicum.gg/shared`, and CN and RU hold `Encyclopedia` alone, which needs no
 * key and no account because the catalogue is read from the game client
 * through the wot-src mirror. That split is what lets a realm be declared long
 * before it is served: the older rule, that a region joins this list last and
 * only once it has a key and all its tables, was the consequence of a region
 * being one boolean.
 *
 * **Neither CN nor RU is served today**, and the Chinese case is the one worth
 * reading, because it was served for a day and taken back out on measurement.
 * The encyclopedia alone is not a region: its catalogue is a strict SUBSET of
 * the European one (1,254 vehicles against 1,264, ten event vehicles missing,
 * and not one the other lacks), every `stats` on it is null for want of a
 * player to aggregate, and the pages around it then offer a dozen sections
 * that answer 404. A realm whose every figure is a dash is not a thinner
 * version of a realm, it is a catalogue the reader already has at `/eu`.
 * Serving it waits on what would make it differ, which is players and clans
 * rather than a catalogue: the `cn_*` tables, a limiter pool of its own, and
 * a discovery seed walked from clan member lists, since no account directory
 * exists to start from.
 *
 * Russia is blocked on something narrower, and on two measured counts. Its URL
 * space is already taken: `ru` is one of the site's 36 interface languages, so
 * `/ru/tanks` resolves as the RUSSIAN rendering of `/tanks` long before
 * anything reads it as a region, and the two cannot share a first segment. And
 * our wot-src mirror's RU branch yields no catalogue at all: every nation
 * fails with `<nation>_vehicles.po resolved empty`, so the live branch returns
 * 0 vehicles where EU and CN both return 1,270.
 *
 * Adding a capability to one of them is still the LAST step for that section,
 * never the first: it needs whatever feeds it AND the per-region tables it
 * reads to exist, or every page and cron it touches hits a table that was
 * never migrated. Keeping both lists explicit rather than deriving them from
 * the env is what stops a stray variable from switching that on.
 */
export type ServedRegion =
  | Region.EU
  | Region.NA
  | Region.ASIA
  | Region.CN;

export const REGIONS: ServedRegion[] = [
  Region.EU,
  Region.NA,
  Region.ASIA,
  Region.CN,
];

/**
 * Narrows to a region we SERVE, which is what every caller actually wants: it
 * tests membership of `REGIONS`, so proving `Region` would be too weak a claim
 * (it would admit `Region.CN` and `Region.RU`, which this returns false for).
 */
export function isRegion(value: string): value is ServedRegion {
  return (REGIONS as readonly string[]).includes(value);
}

/**
 * Pulls the region from the first URL segment, or null if the path has no
 * regional prefix (`/`, `/coverage`, etc). Callers pick their own fallback
 * (cookie, default, ...) so the behavior is uniform across the navbar
 * selector, the search dialog, and the SSR layout.
 */
export function regionFromPathname(
  pathname: string | null | undefined,
): ServedRegion | null {
  if (!pathname) return null;
  const segment = pathname.split("/")[1];
  return isRegion(segment) ? segment : null;
}

export const REGION_API_HOST: Record<Region, string> = {
  [Region.EU]: "api.worldoftanks.eu",
  [Region.NA]: "api.worldoftanks.com",
  [Region.ASIA]: "api.worldoftanks.asia",
  [Region.CN]: "api.wotgame.cn",
  [Region.RU]: "api.tanki.su",
};

export const REGION_PORTAL_HOST: Record<Region, string> = {
  [Region.EU]: "eu.wargaming.net",
  [Region.NA]: "na.wargaming.net",
  [Region.ASIA]: "asia.wargaming.net",
  [Region.CN]: "wgn.wggames.cn",
  [Region.RU]: "lesta.ru",
};

export const REGION_WOT_HOST: Record<Region, string> = {
  [Region.EU]: "worldoftanks.eu",
  [Region.NA]: "worldoftanks.com",
  [Region.ASIA]: "worldoftanks.asia",
  [Region.CN]: "wotgame.cn",
  [Region.RU]: "tanki.su",
};

/**
 * The language code a realm's WoT portal will accept on its SPA endpoints.
 *
 * Not cosmetic, and not a preference: `/wotup/profile/vehicles/list/` VALIDATES
 * it and answers `400 {"language": "value is not allowed"}` for a code the
 * realm does not publish in. Wargaming's three realms publish in English and
 * take `en`; China's portal does not, and takes `zh-cn`, the code in its own
 * URLs.
 *
 * It cost four weeks of Marks of Excellence. The marks read is the only source
 * we have for them (the documented API publishes none), it fails open by
 * design, and it was sending `en` to China, so every profile view since the
 * realm came up on 2026-12-01 read zero marks and said nothing: 0 rows in
 * `cn_player_marks` against 756,646 accounts, and not one of 13,941,341 stored
 * CN vehicle snapshots carrying a value. A board reading "nobody here has three
 * marks" over a realm nobody had ever asked.
 *
 * Only this endpoint is known to validate it. The premium shop catalogue on the
 * same host accepts `en` and answers in Chinese regardless, and the clan calls
 * send no language at all, which is why the Chinese clan rotation was never
 * affected. Russia's value is NOT measured, the realm being unserved: `en` is
 * what it was being sent before this record existed, so it changes nothing, and
 * the record being total is what obliges the next realm to say.
 */
export const REGION_PORTAL_LANGUAGE: Record<Region, string> = {
  [Region.EU]: "en",
  [Region.NA]: "en",
  [Region.ASIA]: "en",
  [Region.CN]: "zh-cn",
  [Region.RU]: "en",
};

export const REGION_LABEL: Record<Region, string> = {
  [Region.EU]: "EU",
  [Region.NA]: "NA",
  [Region.ASIA]: "ASIA",
  [Region.CN]: "CN",
  [Region.RU]: "RU",
};

export const REGION_EMOJI: Record<Region, string> = {
  [Region.EU]: "🌍",
  [Region.NA]: "🌎",
  [Region.ASIA]: "🌏",
  [Region.CN]: "🌏",
  [Region.RU]: "🌍",
};
