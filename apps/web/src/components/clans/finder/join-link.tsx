"use client";

import { ArrowSquareOutIcon, LockSimpleIcon } from "@phosphor-icons/react";
import {
  ClanRecruitingPolicy,
  meetsRecruiting,
  parseRecruitingPolicy,
} from "@unicum.gg/shared";
import { REGION_PORTAL_HOST, type Region } from "@unicum.gg/wargaming";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

const INT = { maximumFractionDigits: 0 } as const;
const PCT = { style: "percent", maximumFractionDigits: 0 } as const;

/** What the link needs off a finder row. Optional fields, because a page
 * prerendered before the columns existed hands rows without them. */
export type JoinLinkClan = {
  clan_id: number;
  recruiting_policy?: string | null;
  recruiting_min_winrate?: number | null;
  recruiting_min_battles?: number | null;
};

/** The signed-in reader's figures, compared with the clan's minimums. */
export type JoinLinkReader = {
  winrate: number | null;
  battles: number | null;
};

/**
 * The finder row's way to the clan, quiet on purpose: an icon at the end of the
 * row, everything it knows in the tooltip.
 *
 * Wargaming's API cannot file an application, so it hands the reader to the
 * clan's page on the portal, where they are signed in already and the button
 * lives. The policy and the minimums are the portal's own, so the tooltip
 * says beforehand what that page will: that a closed clan takes invitations
 * only, who decides on an application, and whether the reader clears the bar.
 */
export function JoinLink({
  region,
  clan,
  reader,
}: {
  region: Region;
  clan: JoinLinkClan;
  reader: JoinLinkReader | null;
}) {
  const { t } = useTranslation("components/clans/finder/board");
  const { num } = useFormat();
  const policy = parseRecruitingPolicy(clan.recruiting_policy);
  const closed = policy === ClanRecruitingPolicy.Closed;
  const minimums = {
    minWinrate: clan.recruiting_min_winrate ?? null,
    minBattles: clan.recruiting_min_battles ?? null,
  };
  const asks = [
    minimums.minWinrate !== null &&
      t("join.min-winrate", { value: num(PCT).format(minimums.minWinrate) }),
    minimums.minBattles !== null &&
      t("join.min-battles", { value: num(INT).format(minimums.minBattles) }),
  ].filter((x): x is string => typeof x === "string");
  const meets =
    policy && !closed && reader && asks.length > 0
      ? meetsRecruiting(minimums, reader)
      : null;
  const Icon = closed ? LockSimpleIcon : ArrowSquareOutIcon;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <a
          href={`https://${REGION_PORTAL_HOST[region]}/clans/wot/${clan.clan_id}/`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={closed ? t("join.closed") : t("apply")}
          className={cn(
            "inline-flex p-1 align-middle transition-colors hover:text-foreground",
            closed ? "text-muted-foreground/40" : "text-muted-foreground/60",
          )}
        >
          <Icon className="size-4" weight="bold" />
        </a>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 flex-col items-start gap-1">
        {policy && <p>{t(`join.policy.${policy}`)}</p>}
        {policy && !closed && (
          <p>
            {asks.length > 0
              ? t("join.minimums", { list: asks.join(", ") })
              : t("join.no-minimums")}
          </p>
        )}
        {meets !== null && (
          <p className="font-semibold">
            {meets ? t("join.you-meet") : t("join.you-miss")}
          </p>
        )}
        <p className="opacity-70">{t("apply-tip")}</p>
      </TooltipContent>
    </Tooltip>
  );
}
