"use client";

import { Crest, CrestKind } from "@/components/entity/badges/crest";
import APP from "@/constants/app";
import { useTranslation } from "@/hooks/use-translation";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Booster crest, worn on the profile of a player whose linked Discord account
 * boosts the unicum.gg server, for as long as the boost runs. Links to the
 * server, which is where a reader who wonders what it means can find out.
 */
export function BoosterBadge({ size = 16 }: { size?: number }) {
  const { t } = useTranslation("components/entity/badges/player-badges");
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            href={APP.EXTERNAL.DISCORD}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex"
            aria-label={t("server-booster")}
          >
            <Crest kind={CrestKind.Booster} size={size} />
          </a>
        </TooltipTrigger>
        <TooltipContent>{t("server-booster-hint", { name: APP.NAME })}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
