import { SegmentedControl } from "@/components/segmented-control";
import { getTranslation } from "@/lib/translations.server";

/**
 * The player/clan switch of a board read from both sides: the same
 * two-segment control `/players` and `/clans` use to swap between their
 * leaderboards (`LeaderboardTabs`), pointed at the two halves of one event.
 * Maneuvers ranks both natively; Onslaught ranks players, and its clan half is
 * our own fold of the same standings.
 *
 * Reuses the `leaderboard-tabs` labels ("Joueurs"/"Clans"); they are the same
 * two words.
 */
export async function PlayersClansSwitch({
  current,
  playersHref,
  clansHref,
  locale,
}: {
  current: "players" | "clans";
  playersHref: string;
  clansHref: string;
  /** The route's own segment: this renders on the server, so it has no request
   * to read the language from. */
  locale: string;
}) {
  const { t } = await getTranslation("components/leaderboard-tabs", locale);
  return (
    <SegmentedControl
      active={current}
      segments={[
        { id: "players", label: t("players"), href: playersHref },
        { id: "clans", label: t("clans"), href: clansHref },
      ]}
    />
  );
}
