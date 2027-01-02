import { BoardUpdated } from "@/components/board-updated";
import { battleTypeName } from "@/components/game-name";
import { Interpolate } from "@/components/interpolate";
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import { numberFormat } from "@/lib/format";
import { PlayersClansSwitch } from "@/components/players-clans-switch";
import {
  CompetitivePlayersBoard,
  type CompetitivePlayersData,
} from "@/components/players/list/tournaments/board";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import {
  BattleType,
  COMPETITIVE_ACTIVE_DAYS,
  COMPETITIVE_MIN_MATCHES,
  CompetitiveFormat,
  hasCompetitiveRating,
} from "@unicum.gg/shared";
import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

// Shared body for /players/tournaments (EU default) and
// /<region>/players/tournaments: the competitive rating read by player, linked
// across to the clan board built from it.
const PCT_FORMAT = { style: "percent", maximumFractionDigits: 0 } as const;

export async function CompetitivePlayersView({
  region,
  locale,
}: {
  region: Region;
  locale: string;
}) {
  const data: CompetitivePlayersData = await buildSafe(
    () => unicum.region(region).players.tournaments(),
    {
      format: CompetitiveFormat.Onslaught,
      published: hasCompetitiveRating(region),
      computed_at: null,
      min_matches: COMPETITIVE_MIN_MATCHES,
      active_days: COMPETITIVE_ACTIVE_DAYS,
      players: [],
    },
  );

  const [{ t }, { t: tGame }] = await Promise.all([
    getTranslation("components/players/list/tournaments/view", locale),
    getTranslation("game/vocabulary", locale),
  ]);
  const mode = battleTypeName(BattleType.Onslaught, tGame);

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
              wrap={{ accent: (text) => <span className="text-brand">{text}</span> }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {t("intro", { mode, region: REGION_LABEL[region] })}
          </p>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-fd-muted-foreground">
            {t("ranked-rule", { matches: data.min_matches, days: data.active_days })}
          </p>
          {/* The forecast's record is the rating's best credential: a figure
              anybody can check on every settled tournament page. */}
          {data.forecast_record && (
            <p className="mx-auto mt-4 max-w-2xl font-medium">
              <Interpolate
                template={t("forecast-record", {
                  share: numberFormat(locale, PCT_FORMAT).format(
                    data.forecast_record.correct / data.forecast_record.matches,
                  ),
                  matches: numberFormat(locale).format(data.forecast_record.matches),
                })}
                wrap={{ accent: (text) => <span className="font-bold text-brand">{text}</span> }}
              />
            </p>
          )}
          <div className="mt-6 flex justify-center">
            <PlayersClansSwitch
              current="players"
              playersHref={ROUTES.PLAYERS_TOURNAMENTS(region)}
              clansHref={ROUTES.CLANS_TOURNAMENTS(region)}
              locale={locale}
            />
          </div>
          <BoardUpdated at={data.computed_at} />
        </PanelContent>
      </Panel>

      <PanelSeparator />
      <CompetitivePlayersBoard region={region} data={data} />
    </div>
  );
}
