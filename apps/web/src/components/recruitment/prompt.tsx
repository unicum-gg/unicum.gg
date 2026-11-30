"use client";

import { isRegion, REGION_LABEL, type Region } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";

/** Why a recruitment list is not ranked for the reader, when it is not. */
export enum RecruitmentGap {
  /** Not signed in: the ranking is what signing in gets you. */
  SignedOut = "signed-out",
  /** Signed in on another server than the page's. */
  OtherRegion = "other-region",
  /** Signed in, but we hold no record of the account (yet). */
  Untracked = "untracked",
  /** Signed in with no clan, on the board that ranks for a clan. */
  NoClan = "no-clan",
}

/**
 * The line above a recruitment list a SIGNED-IN reader is shown without their
 * own ranking, saying why and offering the one action that helps: their own
 * server's list, or (on the clanless board, with no clan) the clan finder. A
 * signed-out reader gets `RecruitmentOffer` instead, which asks for more.
 */
export function RecruitmentPrompt({
  gap,
  side,
  region,
  accountRegion,
}: {
  gap: RecruitmentGap;
  /** The page's own region. */
  region: Region;
  /** Which page this sits on: the clan finder or the clanless board. */
  side: "finder" | "clanless";
  accountRegion: string | null;
}) {
  const { t } = useTranslation("components/recruitment/prompt");
  const own = accountRegion && isRegion(accountRegion) ? accountRegion : null;

  const action = (() => {
    switch (gap) {
      case RecruitmentGap.OtherRegion:
        return own ? (
          <Button size="sm" asChild>
            <Link href={pageFor(side, own)}>
              {t("go-region", { region: REGION_LABEL[own] })}
            </Link>
          </Button>
        ) : null;
      case RecruitmentGap.NoClan:
        return (
          <Button size="sm" asChild>
            <Link href={ROUTES.CLANS_FINDER(region)}>
              {t("go-finder")}
            </Link>
          </Button>
        );
      default:
        return null;
    }
  })();

  return (
    <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center sm:text-left">
      <p className="text-sm text-muted-foreground">
        {t(`${side}.${gap}`, {
          region: own ? REGION_LABEL[own] : "",
        })}
      </p>
      {action}
    </div>
  );
}

function pageFor(side: "finder" | "clanless", region: Region): string {
  return side === "finder"
    ? ROUTES.CLANS_FINDER(region)
    : ROUTES.PLAYERS_CLANLESS(region);
}
