import { BoardUpdated } from "@/components/board-updated";
import { CalendarCrossLink } from "@/components/calendar/cross-link";
import {
  OnslaughtClansBoard,
  type OnslaughtClansData,
} from "@/components/clans/list/onslaught/board";
import { battleTypeName } from "@/components/game-name";
import { Interpolate } from "@/components/interpolate";
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import { PlayersClansSwitch } from "@/components/players-clans-switch";
import { onslaughtSeasonLine } from "@/components/players/list/onslaught/season-line";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import { BattleType } from "@unicum.gg/shared";
import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

const EMPTY_BOARD: OnslaughtClansData = {
  season: null,
  seasons: [],
  clans: [],
  totals: { ranked: 0, in_clan: 0 },
};

// Shared body for /clans/onslaught (EU default) and /<region>/clans/onslaught:
// the Onslaught board read by clan, linked across to the player board it is
// folded from. The newest season renders statically; `?season=` is read by the
// board itself, as on the player side.
export async function OnslaughtClansView({
  region,
  locale,
}: {
  region: Region;
  locale: string;
}) {
  const initial = await buildSafe(
    () => unicum.region(region).clans.onslaught(),
    EMPTY_BOARD,
  );

  const [{ t }, { t: tGame }, seasonLine] = await Promise.all([
    getTranslation("components/clans/list/onslaught/view", locale),
    getTranslation("game/vocabulary", locale),
    onslaughtSeasonLine(initial.season, locale),
  ]);
  const mode = battleTypeName(BattleType.Onslaught, tGame);
  const updatedAt =
    initial.season?.lastRecalculationTs != null
      ? new Date(initial.season.lastRecalculationTs * 1000)
      : null;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Panel>
        <PanelContent className="relative px-4 py-12 text-center">
          <div className="mb-2 text-sm uppercase tracking-wide text-fd-muted-foreground">
            {REGION_EMOJI[region]} {REGION_LABEL[region]}
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            <Interpolate
              template={t("heading", { mode })}
              wrap={{
                accent: (text) => <span className="text-brand">{text}</span>,
              }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {t("intro", { mode, region: REGION_LABEL[region] })}
          </p>
          <div className="mt-6 flex justify-center">
            <PlayersClansSwitch
              current="clans"
              playersHref={ROUTES.PLAYERS_ONSLAUGHT(region)}
              clansHref={ROUTES.CLANS_ONSLAUGHT(region)}
              locale={locale}
            />
          </div>
          {seasonLine ? (
            <p className="mt-3 text-sm text-fd-muted-foreground">
              {seasonLine}
            </p>
          ) : null}
          <BoardUpdated at={updatedAt} />
        </PanelContent>
      </Panel>

      <PanelSeparator />
      <OnslaughtClansBoard region={region} initial={initial} />

      <PanelSeparator />
      <CalendarCrossLink region={region} locale={locale} />
    </div>
  );
}
