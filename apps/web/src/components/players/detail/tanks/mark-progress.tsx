"use client";

import dynamic from "next/dynamic";
import { PuzzlePieceIcon } from "@phosphor-icons/react";
import type { PlayerTankMarkPoint } from "@unicum.gg/shared";
import Link from "@/components/link";
import { MountOnVisible } from "@/components/mount-on-visible";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";

// Loaded when it mounts, like the rating chart under it: recharts is the bulk
// of the page's JS and a chart carries no text worth indexing.
const MarkHistoryChart = dynamic(
  () => import("./mark-chart").then((m) => m.MarkHistoryChart),
  { ssr: false, loading: () => <div className="h-56 w-full" /> },
);

/**
 * How the marks on the gun moved, under the block saying when the last one
 * landed.
 *
 * The damage rating when the mod has read it at least twice, since that is
 * the figure the marks are awarded on and the one somebody grinding a mark
 * watches. Otherwise the mark count, which the portal gives for everybody but
 * only as a step, with a line saying where the finer curve comes from. Fewer
 * than two readings of either draws nothing: a single point is not a
 * progression, and the block above already says what it is.
 */
export function TankMarkProgress({ points }: { points: PlayerTankMarkPoint[] }) {
  const { t } = useTranslation("components/players/detail/tanks/mark-chart");
  const percentReadings = points.filter((p) => p.percent !== null).length;
  const markReadings = points.filter((p) => p.marks !== null).length;
  const percent = percentReadings >= 2;
  if (!percent && markReadings < 2) return null;

  return (
    <div>
      <h4 className="mb-1.5 text-sm font-semibold">{t("title")}</h4>
      <MountOnVisible placeholder={<div className="h-56 w-full" />}>
        <MarkHistoryChart points={points} percent={percent} />
      </MountOnVisible>
      {percent ? null : (
        <p
          className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${styles.mutedText}`}
        >
          {/* A player who runs the mod but was read once has nothing to
              install: the curve simply starts at the next reading. */}
          {percentReadings > 0 ? (
            t("percent-pending")
          ) : (
            <>
              <span>{t("marks-only")}</span>
              <Link
                href={ROUTES.MODS}
                className="inline-flex items-center gap-1 font-medium text-fd-primary hover:underline"
              >
                <PuzzlePieceIcon weight="fill" className="size-3" />
                {t("get-the-mod")}
              </Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}
