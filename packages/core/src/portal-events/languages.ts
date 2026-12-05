import { Region } from "@unicum.gg/wargaming";


/**
 * The languages each portal publishes its events widget in, by the portal's own
 * code, measured 2026-11-26 by asking every portal for each of our locales.
 * The others either redirect to English or serve a page without the widget
 * (Asia's `vi` and `th`). Asia's `ja` and `ko` answer with the widget and an
 * empty week; they are read anyway, since they cost one request an hour and
 * would start filling the day Wargaming writes them.
 */
export const PORTAL_EVENTS_LANGUAGES: Record<Region, readonly string[]> = {
  [Region.EU]: ["en", "fr", "de", "pl", "cs", "es", "it", "hu", "tr", "uk", "ru"],
  [Region.NA]: ["en", "es-ar", "pt-br"],
  [Region.ASIA]: ["en", "zh-tw", "zh-sg", "ja", "ko"],
  // China publishes one language and only one: `en`, `zh-tw` and `ru` all
  // answer its own 404 page, and `zh-cn` 301s onto the bare root, which the
  // transport follows. The widget itself is the same one (measured
  // 2026-12-01: five events carrying the same keys the other portals use,
  // category/color/end/icon/image/link/start/tag/title).
  [Region.CN]: ["zh-cn"],
  // Lesta's portal answers on both its languages and carries no such widget
  // at all, so there is nothing here to read rather than a language missing.
  [Region.RU]: [],
};

/**
 * The language a region's entries are keyed and titled in: the first it
 * publishes, so English wherever there is English. China has none, and asking
 * its portal for `/en/` answered 404 on every tick from the day it was served
 * (2026-12-01 to 12-05) while its calendar sat empty.
 */
export const portalEventsLanguage = (region: Region): string =>
  PORTAL_EVENTS_LANGUAGES[region][0] ?? "en";
