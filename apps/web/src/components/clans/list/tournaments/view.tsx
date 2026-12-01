import { BoardUpdated } from "@/components/board-updated";
import {
  CompetitiveClansBoard,
  type CompetitiveClansData,
} from "@/components/clans/list/tournaments/board";
import { battleTypeName } from "@/components/game-name";
import { Interpolate } from "@/components/interpolate";
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import { PlayersClansSwitch } from "@/components/players-clans-switch";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import {
  BattleType,
  COMPETITIVE_CLAN_LINEUP,
  CompetitiveFormat,
  hasCompetitiveRating,
} from "@unicum.gg/shared";
import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

// Shared body for /clans/tournaments (EU default) and
// /<region>/clans/tournaments: the competitive rating read by clan, folded
// from the player board it links across to.
export async function CompetitiveClansView({
  region,
  locale,
}: {
  region: Region;
  locale: string;
}) {
  const data: CompetitiveClansData = await buildSafe(
    () => unicum.region(region).clans.tournaments(),
    {
      format: CompetitiveFormat.Onslaught,
      published: hasCompetitiveRating(region),
      computed_at: null,
      lineup_size: COMPETITIVE_CLAN_LINEUP,
      clans: [],
    },
  );

  const [{ t }, { t: tGame }] = await Promise.all([
    getTranslation("components/clans/list/tournaments/view", locale),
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
            {t("intro", { mode, region: REGION_LABEL[region], count: data.lineup_size })}
          </p>
          <div className="mt-6 flex justify-center">
            <PlayersClansSwitch
              current="clans"
              playersHref={ROUTES.PLAYERS_TOURNAMENTS(region)}
              clansHref={ROUTES.CLANS_TOURNAMENTS(region)}
              locale={locale}
            />
          </div>
          <BoardUpdated at={data.computed_at} />
        </PanelContent>
      </Panel>

      <PanelSeparator />
      <CompetitiveClansBoard region={region} data={data} />
    </div>
  );
}
