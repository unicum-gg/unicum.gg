import { PlayersClansSwitch } from "@/components/players-clans-switch";
import ROUTES from "@/constants/routes";
import type { Region } from "@unicum.gg/wargaming";

/** The player/clan switch for the Maneuvers boards: one event, two boards. */
export function ManeuversBoardSwitch({
  current,
  region,
  locale,
}: {
  current: "players" | "clans";
  region: Region;
  locale: string;
}) {
  return (
    <PlayersClansSwitch
      current={current}
      playersHref={ROUTES.PLAYERS_MANEUVERS(region)}
      clansHref={ROUTES.CLANS_MANEUVERS(region)}
      locale={locale}
    />
  );
}
