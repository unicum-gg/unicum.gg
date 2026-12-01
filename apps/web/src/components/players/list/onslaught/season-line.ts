import type { TranslateFunction } from "@onruntime/translations";
import { seasonName } from "@/components/game-name";
import { dateFormat } from "@/lib/format";
import { getTranslation } from "@/lib/translations.server";

type SeasonFacts = {
  name: string;
  codename: string | null;
  seasonOrdinal: string | null;
  startDate: string | null;
  endDate: string | null;
  ended: boolean;
};

/**
 * The hero line naming the season a board renders: its own name in the
 * reader's language, its dates, and whether the standings are final. Shared by
 * the player and the clan board, which read one season from two sides and must
 * say so in the same words.
 */
export async function onslaughtSeasonLine(
  season: SeasonFacts | null,
  locale: string,
): Promise<string | null> {
  if (!season) return null;
  const [{ t }, { t: tSeasons }] = await Promise.all([
    getTranslation("components/players/list/onslaught/view", locale),
    getTranslation("game/onslaught-seasons", locale),
  ]);
  return formatSeasonLine(season, locale, t, tSeasons);
}

function formatSeasonLine(
  season: SeasonFacts,
  locale: string,
  t: TranslateFunction,
  tSeasons: TranslateFunction,
): string {
  // The reader's own calendar: a season's dates are read, not parsed, and
  // "2 sept. 2026" is what a French reader expects where "Sep 2, 2026" is not.
  const dateFmt = dateFormat(locale, "d MMM yyyy");
  return [
    // The season's own name, in the reader's language: the client ships it
    // under the ordinal it was released in, and the board itself serves only
    // dates. Falls back to the English codename core resolved.
    seasonName(season.seasonOrdinal, season.codename ?? season.name, tSeasons),
    season.startDate && season.endDate
      ? t("season.range", {
          start: dateFmt.format(new Date(season.startDate)),
          end: dateFmt.format(new Date(season.endDate)),
        })
      : null,
    t(season.ended ? "season.final" : "season.live"),
  ]
    .filter(Boolean)
    .join(" · ");
}
