"use client";

import type { Region } from "@unicum.gg/wargaming";
import { Panel, PanelContent, PanelHeader, PanelTitle } from "@/components/panel";
import { PanelHeaderLink } from "@/components/panel-header-link";
import { PlayerBattlesTable } from "@/components/players/detail/overview/battles-table";
import type { BattlesCatalogPayload } from "@/components/battles/list/catalog";
import { topBattleRows } from "@/components/tanks/detail/loadouts/build-views";
import ROUTES from "@/constants/routes";
import { useRatingMetric } from "@/hooks/use-rating-metric";
import { useTranslation } from "@/hooks/use-translation";

/** The newest replays of one server, and which server they are. */
export type LatestReplaysSlice = {
  /** The region these replays were played on, which is what they are drawn as. */
  region: Region;
  payload: BattlesCatalogPayload | null;
};

/**
 * The newest replays of the server being read, drawn as the replay catalogue
 * draws them, with the way into the whole catalogue in the header.
 *
 * **One server's rows come with the page, not four**, which is the heaviest of
 * the home's savings: this is the most expensive call it makes (77ms of CPU and
 * 700ms of wall clock against 16ms for a player board, measured on the
 * standalone build on 2026-12-29), so fetching four to draw one was most of
 * what the page spent. Nothing is lost and nothing is fetched in their place,
 * for the reason `TopPlayers` gives: the proxy redirects a reader onto their own
 * region's URL before any of this renders, so the page is always rendered for
 * the server being read, and `region` travels with the rows so the links can
 * only ever point at the server they came from.
 *
 * Absent rather than empty when a server has none yet, which is also what a
 * realm the mod does not feed looks like.
 */
export function LatestReplays({ initial }: { initial: LatestReplaysSlice }) {
  const { t } = useTranslation("components/home/latest-replays");
  const { wnMetric: metric } = useRatingMetric();
  const { region, payload } = initial;
  if (!payload?.battles.length) return null;
  const rows = topBattleRows({ topBattles: payload.battles }).map((row, index) => ({
    ...row,
    replayStats: payload.battles[index]?.stats,
  }));

  return (
    <Panel>
      <PanelHeader className="flex flex-wrap items-center justify-between gap-2">
        <PanelTitle>{t("title")}</PanelTitle>
        <PanelHeaderLink href={ROUTES.BATTLES(region)}>{t("all")}</PanelHeaderLink>
      </PanelHeader>
      <PanelContent className="p-0">
        <PlayerBattlesTable
          region={region}
          metric={metric}
          battles={rows}
          withVehicle
          battleHref={(battle) =>
            battle.player
              ? ROUTES.BATTLE_PLAYER(region, battle.id, battle.player.accountId)
              : ROUTES.BATTLE(region, battle.id)
          }
        />
      </PanelContent>
    </Panel>
  );
}
