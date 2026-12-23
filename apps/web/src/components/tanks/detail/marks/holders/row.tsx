"use client";

import type React from "react";
import {
  RATING_COLOR_CLASS,
  RATING_METRIC_LABEL,
  RatingMetric,
  type WnRatingMetric,
  winrateColor,
  wn7Color,
  wn8Color,
  wnxColor,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import type { TankMarkHolder } from "@/app/api/[region]/tanks/[slug]/mark-holders/schema.api";
import { PuzzlePieceIcon } from "@phosphor-icons/react/dist/ssr";
import { PlayerName } from "@/components/entity/player-name";
import { identityFromRow } from "@/components/entity/player-identity";
import { GlossaryLabel } from "@/components/glossary/label";
import Link from "@/components/link";
import { OWN_ROW_CLASS, OWN_ROW_GHOST_HEAD } from "@/components/own-row/style";
import { RankMedal } from "@/components/rank-medal";
import { MOE_COLORS, MoEIcon } from "@/components/tanks/moe-icon";
import {
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { styles } from "@/lib/styles";
import { cn } from "@/lib/utils";

const INT = { maximumFractionDigits: 0 } as const;
const PCT = { minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
const PROGRESS = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} as const;

const RATING_COLOR: Record<WnRatingMetric, (value: number) => string> = {
  [RatingMetric.Wn7]: (value) => RATING_COLOR_CLASS[wn7Color(value)],
  [RatingMetric.Wn8]: (value) => RATING_COLOR_CLASS[wn8Color(value)],
  [RatingMetric.Wnx]: (value) => RATING_COLOR_CLASS[wnxColor(value)],
};

/** The glossary entry the Combined heading opens, by its English anchor: the
 * anchors match on the label the glossary was written against, whatever the
 * reader's language. */
const COMBINED_ANCHOR = "Combined damage";

/** Damage plus assistance per battle, what the marks are measured on. */
export const combined = (h: TankMarkHolder) => h.avg_damage + h.avg_assist;

/** The list's table class, shared with the floating row under it. */
export const MARK_HOLDERS_TABLE_CLASS = "mb-px! [&_tr]:h-11";

/** The list's header. `ghost` draws it invisible, to lay the floating row's
 * columns out as the list's are (see `OWN_ROW_GHOST_HEAD`). */
export function MarkHoldersHead({
  hasProgress,
  ratings,
  ghost = false,
}: {
  /** Whether anybody on the vehicle runs the mod, which the column needs. */
  hasProgress: boolean;
  /** The ratings the vehicle has a figure for. */
  ratings: WnRatingMetric[];
  ghost?: boolean;
}) {
  const { t } = useTranslation("components/tanks/detail/marks/holders/index");
  return (
    <TableHeader {...(ghost ? OWN_ROW_GHOST_HEAD : {})}>
      <TableRow>
        <TableHead className="w-12 whitespace-nowrap px-4! text-center!">
          #
        </TableHead>
        <TableHead>{t("player")}</TableHead>
        <TableHead className="w-16 text-center!">
          {t("marks-col")}
        </TableHead>
        {hasProgress ? (
          <TableHead className="w-24 text-right!">
            <GlossaryLabel tip={t("progress-tip")}>
              {t("progress")}
            </GlossaryLabel>
          </TableHead>
        ) : null}
        <TableHead className="w-28 text-right!">
          <GlossaryLabel tip={t("marked-tip")}>
            {t("marked")}
          </GlossaryLabel>
        </TableHead>
        <TableHead className="hidden w-28 text-right! sm:table-cell">
          <GlossaryLabel tip={t("marked-on-tip")}>
            {t("marked-on")}
          </GlossaryLabel>
        </TableHead>
        <TableHead
          className={cn(styles.hiddenColumn, "w-20 text-right!")}
        >
          <GlossaryLabel>{t("battles")}</GlossaryLabel>
        </TableHead>
        <TableHead className="hidden w-24 text-right! md:table-cell">
          <GlossaryLabel>{t("damage")}</GlossaryLabel>
        </TableHead>
        <TableHead className="hidden w-24 text-right! lg:table-cell">
          <GlossaryLabel>{t("assist")}</GlossaryLabel>
        </TableHead>
        <TableHead className="w-28 text-right!">
          <GlossaryLabel label={COMBINED_ANCHOR}>
            {t("combined")}
          </GlossaryLabel>
        </TableHead>
        <TableHead className="hidden w-20 text-right! md:table-cell">
          <GlossaryLabel>{t("wr")}</GlossaryLabel>
        </TableHead>
        {ratings.map((m) => (
          <TableHead
            key={m}
            data-rating-wn-col={m}
            className="hidden w-20 pr-4 text-right! sm:table-cell"
          >
            <GlossaryLabel label={RATING_METRIC_LABEL[m]}>
              {RATING_METRIC_LABEL[m]}
            </GlossaryLabel>
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

/**
 * One holder. The floating row is this row with the reader's own: `rankLabel`
 * and `nameTrailing` are what it adds.
 */
export function MarkHolderRow({
  holder: h,
  region,
  slug,
  hasProgress,
  ratings,
  highlight = false,
  rankLabel,
  nameTrailing,
}: {
  holder: TankMarkHolder;
  region: Region;
  /** A name leads to that player's page on this vehicle. */
  slug: string;
  hasProgress: boolean;
  ratings: WnRatingMetric[];
  /** The reader's own row, in the list and floating under it. */
  highlight?: boolean;
  /** Replaces the rank cell's content. */
  rankLabel?: React.ReactNode;
  /** After the name. */
  nameTrailing?: React.ReactNode;
}) {
  const { t } = useTranslation("components/tanks/detail/marks/holders/index");
  const { num, date } = useFormat();
  // A cached payload from before the field existed carries no date.
  const markedAt = h.marked_at ? new Date(h.marked_at) : null;
  const markedOn = markedAt ? date("d MMM yyyy").format(markedAt) : null;
  return (
    <TableRow data-own={highlight || undefined} className={cn(highlight && OWN_ROW_CLASS)}>
      <TableCell
        className={cn(
          "px-2! text-center font-mono tabular-nums",
          highlight ? "font-semibold text-brand-strong" : "text-muted-foreground",
        )}
      >
        {rankLabel ??
          (h.rank === 1 || h.rank === 2 || h.rank === 3 ? (
            <RankMedal rank={h.rank} className="mx-auto" />
          ) : (
            h.rank
          ))}
      </TableCell>
      <TableCell className="min-w-0">
        {/* To this player's page ON THIS VEHICLE, as the
            loadouts board does: the reader is on the vehicle. */}
        <PlayerName
          region={region}
          player={identityFromRow(h)}
          href={ROUTES.PLAYER_TANK(region, h.nickname, slug)}
          trailing={nameTrailing}
        />
      </TableCell>
      <TableCell
        className="text-center"
        title={t("marks", { count: h.marks })}
      >
        <span className="inline-flex justify-center">
          <MoEIcon
            bars={h.marks as 1 | 2 | 3}
            color={MOE_COLORS[h.marks as 1 | 2 | 3]}
          />
        </span>
      </TableCell>
      {hasProgress ? (
        <TableCell className="text-right tabular-nums">
          {/* The mod's own figure, and the reason this row may
              lead: the pill says where it comes from and how to
              get one. */}
          {h.mark_percent != null ? (
            <Link
              href={ROUTES.MODS}
              title={t("mod-pill")}
              className="inline-flex items-center gap-1.5 font-semibold hover:underline"
            >
              <PuzzlePieceIcon
                weight="fill"
                className="size-3.5 text-primary"
              />
              {num(PROGRESS).format(h.mark_percent)}%
            </Link>
          ) : null}
        </TableCell>
      ) : null}
      <TableCell
        className="text-right font-semibold tabular-nums"
        title={
          h.mark_observed
            ? undefined
            : t("marked-unobserved", { battles: h.marked_by })
        }
      >
        {/* Already there when we first saw the vehicle: the
            figure is when we started looking, said as a bound. */}
        {h.mark_observed
          ? num(INT).format(h.marked_by)
          : `≤ ${num(INT).format(h.marked_by)}`}
      </TableCell>
      <TableCell
        className="hidden whitespace-nowrap text-right tabular-nums sm:table-cell"
        title={
          markedOn
            ? t(h.mark_observed ? "marked-on-observed" : "marked-on-unobserved", {
                date: markedOn,
              })
            : undefined
        }
      >
        {/* Always an upper bound; the "≤" says it may be far from the day. */}
        {markedOn ? (h.mark_observed ? markedOn : `≤ ${markedOn}`) : null}
      </TableCell>
      <TableCell
        className={cn(
          styles.hiddenColumn,
          "text-right tabular-nums text-muted-foreground",
        )}
      >
        {num(INT).format(h.battles)}
      </TableCell>
      <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">
        {num(INT).format(h.avg_damage)}
      </TableCell>
      <TableCell className="hidden text-right tabular-nums text-muted-foreground lg:table-cell">
        {num(INT).format(h.avg_assist)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {num(INT).format(combined(h))}
      </TableCell>
      <TableCell
        className={cn(
          "hidden text-right tabular-nums md:table-cell",
          RATING_COLOR_CLASS[winrateColor(h.winrate / 100)],
        )}
      >
        {num(PCT).format(h.winrate)}%
      </TableCell>
      {ratings.map((m) => {
        const value = h[m];
        return (
          <TableCell
            key={m}
            data-rating-wn-col={m}
            className={cn(
              "hidden pr-4 text-right font-semibold tabular-nums sm:table-cell",
              value != null && RATING_COLOR[m](value),
            )}
          >
            {value != null ? num(INT).format(value) : null}
          </TableCell>
        );
      })}
    </TableRow>
  );
}
