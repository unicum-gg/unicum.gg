import {
  BattleCatalogSort,
  catalogTotalFor,
  DEFAULT_BATTLE_CATALOG_SORT,
  LATEST_BATTLE_VERSION,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import { battleOfAccount } from "@unicum.gg/core/battles/read";
import {
  catalogBattlesPooled,
  catalogFacetsPooled,
  catalogVersionsPooled,
  countCatalogBattlesByRegion,
} from "@unicum.gg/core/battles/catalog-pool";
import { pictureBattleRows } from "@/services/battles/rows";
import { battleFilterFrom } from "@/services/battles/filter";
import { interfaceLanguage } from "@/services/openapi/locale";
import PAGINATION from "@/constants/pagination";

/** The most battles one page may ask for. */
const MAX_LIMIT = 100;

/**
 * The replay catalogue's answer, over one realm or over all of them.
 *
 * One body for both endpoints rather than two that must be kept in step: the
 * regional route passes its own realm and the region-less one passes every
 * realm serving the section, and nothing else about them differs. The pooled
 * reader over a single realm is the per-realm read, so the shared path costs
 * the narrow case nothing.
 */
export async function battlesCatalogPayload(
  req: Request,
  /** Every realm the list may hold, which is one realm on a regional route and
   * all of them that serve the section on the pooled one. */
  regions: readonly Region[],
  /**
   * The realm a reader narrowed to from inside the pooled list, if any.
   *
   * Applied after `regions` rather than instead of it, so the server counts
   * below still describe every realm the list COULD hold: a chip row whose
   * other three options read zero the moment one is picked is a dead end
   * rather than a filter.
   */
  only?: Region,
) {
  const query = new URL(req.url).searchParams;
  const askedLimit = Number(query.get("limit"));
  const limit = Math.min(
    Number.isInteger(askedLimit) && askedLimit > 0
      ? askedLimit
      : PAGINATION.SIZE.FEED,
    MAX_LIMIT,
  );
  const askedPage = Number(query.get("page"));
  const page = Number.isInteger(askedPage) && askedPage > 0 ? askedPage : 1;
  // An unknown sort reads as the default rather than a 400: it only picks an
  // order, like the filters beside it.
  const askedSort = query.get("sort");
  const sort = Object.values(BattleCatalogSort).includes(
    askedSort as BattleCatalogSort,
  )
    ? (askedSort as BattleCatalogSort)
    : DEFAULT_BATTLE_CATALOG_SORT;
  const filter = battleFilterFrom(query);
  const wantsFacets = query.get("facets") === "true";
  const wantsLatest = query.get("version") === LATEST_BATTLE_VERSION;
  // `latest` is the newest update holding battles THIS request can show, so
  // the other filters scope it: resolved over the whole catalogue, a single
  // training-room battle of a new update emptied the Random view until a
  // random battle of that update arrived.
  const [versions, latest] = await Promise.all([
    wantsFacets ? catalogVersionsPooled(regions) : Promise.resolve(undefined),
    wantsLatest
      ? catalogVersionsPooled(regions, filter)
      : Promise.resolve(undefined),
  ]);
  if (latest?.[0]) filter.version = latest[0].value;

  const shown = only ? [only] : regions;
  const [entries, byRegion, facets] = await Promise.all([
    catalogBattlesPooled(shown, filter, sort, limit, (page - 1) * limit),
    countCatalogBattlesByRegion(regions, filter),
    wantsFacets ? catalogFacetsPooled(regions) : Promise.resolve(undefined),
  ]);
  const total = catalogTotalFor(byRegion, only);

  // Drawn as a player's own Battles tab draws them, through the same reader and
  // the same picturing service, like the vehicle and map pages' best battles. A
  // battle that vanished between the two reads is dropped rather than drawn half.
  const found = await Promise.all(
    entries.map((entry) =>
      battleOfAccount(
        entry.region,
        entry.accountId,
        entry.arenaUniqueId,
        entry.startedAt,
      ),
    ),
  );
  const kept = entries.flatMap((entry, index) =>
    found[index] ? [{ entry, battle: found[index]! }] : [],
  );
  const served = interfaceLanguage(req);
  // Pictured per realm, since the vehicle and map catalogues a battle is drawn
  // through are the realm's own. The rows are put back in the merged order
  // afterwards rather than grouped on screen: the order IS the ranking.
  const pictured = new Map<number, Awaited<ReturnType<typeof pictureBattleRows>>[number]>();
  await Promise.all(
    [...new Set(kept.map(({ entry }) => entry.region))].map(async (region) => {
      const mine = kept
        .map((each, index) => ({ ...each, index }))
        .filter(({ entry }) => entry.region === region);
      const rows = await pictureBattleRows(
        region,
        mine.map((each) => each.battle),
        served,
      );
      mine.forEach((each, at) => pictured.set(each.index, rows[at]!));
    }),
  );

  const battles = kept.map(({ entry }, index) => ({
    region: entry.region,
    player: {
      nickname: entry.nickname,
      accountId: entry.accountId,
      clanTag: entry.clanTag,
      clanColor: entry.clanColor,
      isVerified: entry.isVerified,
      isSupporter: entry.isSupporter,
      twitchLogin: entry.twitchLogin,
      tournamentWins: entry.tournamentWins,
      tournamentFeaturedWins: entry.tournamentFeaturedWins,
      tournamentBestTitle: entry.tournamentBestTitle,
      onslaughtBestTier: entry.onslaughtBestTier,
      onslaughtBestRank: entry.onslaughtBestRank,
      onslaughtSeasons: entry.onslaughtSeasons,
    },
    stats: { views: entry.views ?? 0, downloads: entry.downloads ?? 0 },
    battle: pictured.get(index)!,
  }));

  return {
    served,
    payload: {
      battles,
      total,
      version: filter.version ?? null,
      region: only ?? null,
      // Always, not only with `facets=true`: the chips are the one filter a
      // pooled list cannot do without, since nothing else on the page says
      // which servers it is holding.
      regions: byRegion.map((row) => ({ value: row.region, count: row.count })),
      ...(facets ? { facets } : {}),
      ...(wantsFacets && versions ? { versions } : {}),
    },
  };
}
