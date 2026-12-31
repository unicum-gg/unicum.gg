"use client";

import useSWR from "swr";
import { Interpolate } from "@/components/interpolate";
import Link from "@/components/link";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { unicum } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

/**
 * Where the player stands on the boards their profile can send a reader to:
 * the tanks board, and the region's streamers when they stream. Under the
 * percentile panel because it answers the same question, where this account
 * sits against the others. Fetched in the browser like the panel above it,
 * and renders nothing for a player on neither board.
 */
export function PlayerBoardRanks({ region, nickname }: { region: Region; nickname: string }) {
  const { t } = useTranslation("components/players/detail/overview/board-ranks");
  const { num } = useFormat();
  const { data } = useSWR(
    ["player-boards", region, nickname] as const,
    ([, r, n]) => unicum.region(r).players(n).boards(),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
  if (!data || (!data.tanks && !data.streamer)) return null;
  const f = (n: number) => num({ maximumFractionDigits: 0 }).format(n);
  const link = (href: string) =>
    function BoardLink(text: string) {
      return (
        <Link href={href} className="font-medium text-fd-foreground underline-offset-2 hover:underline">
          {text}
        </Link>
      );
    };

  return (
    <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-fd-border px-4 py-3 text-sm text-fd-muted-foreground">
      {data.tanks && (
        <span>
          <Interpolate
            template={t("tanks", {
              rank: f(data.tanks.rank),
              ranked: f(data.tanks.ranked),
              tanks: f(data.tanks.tanks),
            })}
            wrap={{ board: link(ROUTES.PLAYERS_TANKS(region)) }}
          />
        </span>
      )}
      {data.streamer && (
        <span>
          <Interpolate
            template={t("streamer", {
              rank: f(data.streamer.rank),
              ranked: f(data.streamer.ranked),
              followers: f(data.streamer.followers),
            })}
            wrap={{ board: link(ROUTES.PLAYERS_STREAMERS(region)) }}
          />
        </span>
      )}
    </div>
  );
}
