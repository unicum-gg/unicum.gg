"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  MARK_PERCENT_THRESHOLDS,
  marksForPercent,
  type PlayerTankMarkPoint,
} from "@unicum.gg/shared";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
} from "@/components/ui/chart";
import { MOE_COLORS } from "@/components/tanks/moe-icon";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";

const PRIMARY_COLOR = "var(--color-fd-primary)";
const MUTED_COLOR = "var(--color-fd-muted-foreground)";
const DAY_PATTERN = "d MMM";
const TOOLTIP_DAY_PATTERN = "EEE d MMM yyyy";
const LEVELS = [1, 2, 3] as const;

type Datum = {
  t: number;
  battles: number;
  value: number;
};

type DotProps = { cx?: number; cy?: number; payload?: Datum };

function colorOf(marks: number): string {
  return marks >= 1 && marks <= 3 ? MOE_COLORS[marks as 1 | 2 | 3] : MUTED_COLOR;
}

/**
 * The marks on one gun over time, drawn from the snapshots.
 *
 * Time on the axis rather than one slot per point: the snapshots land whenever
 * the player plays, so a week parked and a busy evening would otherwise take
 * the same width. The damage rating is drawn against the three bars it is
 * awarded on, each in its mark's colour, so the line says how far the next one
 * is without a second legend; the count alone is a staircase, since a mark is
 * either on the gun or not and anything between two readings is unknown.
 */
export function MarkHistoryChart({
  points,
  percent,
}: {
  points: PlayerTankMarkPoint[];
  /** The mod's damage rating against the three bars when true, the mark
   * count alone as a staircase when false. */
  percent: boolean;
}) {
  const { t } = useTranslation("components/players/detail/tanks/mark-chart");
  const { num, date } = useFormat();

  const data: Datum[] = [];
  for (const p of points) {
    const value = percent ? p.percent : p.marks;
    if (value === null) continue;
    data.push({ t: new Date(p.at).getTime(), battles: p.battles, value });
  }
  const values = data.map((d) => d.value);
  // The rating is drawn from just under its lowest reading rather than from
  // zero: a gun sitting between 80 and 90 for months is a flat line at the top
  // of a 0-100 axis, and the movement is the whole point. Never above the
  // first bar's floor once the line nears it, so the bar stays on the chart.
  const floor = percent
    ? Math.max(0, Math.floor((Math.min(...values) - 5) / 5) * 5)
    : 0;
  const domain: [number, number] = percent ? [floor, 100] : [0, 3];
  // Round steps, so the axis reads 80, 85, 90 rather than wherever recharts'
  // own division of the range happened to fall.
  const step = percent ? (100 - floor > 40 ? 10 : 5) : 1;
  const ticks: number[] = [];
  for (let v = domain[0]; v <= domain[1]; v += step) ticks.push(v);
  const levelOf = (d: Datum) => (percent ? marksForPercent(d.value) : d.value);
  const fmtPercent = num({ minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const config = {
    value: {
      label: percent ? t("series-percent") : t("series-marks"),
      color: PRIMARY_COLOR,
    },
  } satisfies ChartConfig;

  return (
    <ChartContainer
      config={config}
      className="aspect-auto h-56 w-full"
      aria-label={t("chart-label")}
    >
      <AreaChart
        data={data}
        margin={{ left: 0, right: percent ? 56 : 8, top: 8, bottom: 0 }}
      >
        <defs>
          <linearGradient id="fillMarks" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PRIMARY_COLOR} stopOpacity={0.4} />
            <stop offset="100%" stopColor={PRIMARY_COLOR} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.2} />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={["dataMin", "dataMax"]}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
          tickFormatter={(v: number) => date(DAY_PATTERN).format(new Date(v))}
        />
        <YAxis
          type="number"
          domain={domain}
          ticks={ticks}
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={percent ? 48 : 24}
          tickFormatter={(v) => (percent ? `${v}%` : String(v))}
        />
        {percent
          ? LEVELS.filter((l) => MARK_PERCENT_THRESHOLDS[l] >= floor).map(
              (l) => (
                <ReferenceLine
                  key={l}
                  y={MARK_PERCENT_THRESHOLDS[l]}
                  stroke={MOE_COLORS[l]}
                  strokeDasharray="5 4"
                  strokeOpacity={0.8}
                  label={{
                    value: t("threshold", { count: l }),
                    // Outside the plot, in a margin of their own: anywhere
                    // inside it the line runs through them sooner or later,
                    // since the line's whole job is to cross these bars.
                    position: "right",
                    fill: MOE_COLORS[l],
                    fontSize: 11,
                  }}
                />
              ),
            )
          : null}
        <ChartTooltip
          cursor={false}
          content={({ active, payload }) => {
            const d = payload?.[0]?.payload as Datum | undefined;
            if (!active || !d) return null;
            const level = levelOf(d);
            return (
              <div className="grid min-w-[8rem] gap-1 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                <div className="font-medium">
                  {date(TOOLTIP_DAY_PATTERN).format(new Date(d.t))}
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">
                    {percent ? t("series-percent") : t("series-marks")}
                  </span>
                  <span
                    className="font-mono font-medium tabular-nums"
                    style={{ color: colorOf(level) }}
                  >
                    {percent ? `${fmtPercent.format(d.value)}%` : d.value}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">{t("battles")}</span>
                  <span className="font-mono font-medium tabular-nums">
                    {num().format(d.battles)}
                  </span>
                </div>
              </div>
            );
          }}
        />
        <Area
          dataKey="value"
          type={percent ? "monotone" : "stepAfter"}
          stroke={PRIMARY_COLOR}
          strokeWidth={2.5}
          fill="url(#fillMarks)"
          baseValue={domain[0]}
          dot={({ cx, cy, payload }: DotProps) => {
            if (cx === undefined || cy === undefined || !payload) return <g />;
            return (
              <circle
                cx={cx}
                cy={cy}
                r={3}
                fill={colorOf(levelOf(payload))}
                stroke="var(--color-fd-background)"
                strokeWidth={1.5}
              />
            );
          }}
          activeDot={({ cx, cy, payload }: DotProps) => {
            if (cx === undefined || cy === undefined || !payload) return <g />;
            return (
              <circle
                cx={cx}
                cy={cy}
                r={5}
                fill={colorOf(levelOf(payload))}
                stroke="var(--color-fd-background)"
                strokeWidth={2}
              />
            );
          }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
