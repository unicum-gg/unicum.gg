"use client";

import { useLocale } from "@onruntime/translations/react";
import { dateLocale } from "@/lib/date-locale";
import type { NumberFormatter } from "@/lib/format";

import { useFormat } from "@/hooks/use-format";
import { Hint } from "@/components/hint";
import { statLabel } from "@/components/stat-label";

import { useTranslation } from "@/hooks/use-translation";
import { useStatLabels } from "@/hooks/use-stat-labels";
import { format } from "date-fns";
import Image from "next/image";
import { ClanTag } from "@/components/entity/clan-tag";
import { ClanBadges } from "@/components/entity/badges/clan-rank-badge";
import type { ClanRankBadge as ClanRankBadgeData } from "@unicum.gg/shared";
import { AutoFitText } from "@/components/auto-fit-text";
import { RosterBoostBadge } from "@/components/clans/roster-boost-badge";
import { useClanSupporters } from "@/components/clans/clan-supporters-badge";
import { useSession } from "@/lib/auth-client";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { ClanActionsMenu } from "@/components/clans/detail/actions-menu";
import { CompareWithButton } from "@/components/clans/detail/compare-with-button";
import { MatchButton } from "@/components/recruitment/match-button";
import { LanguageFlags } from "@/components/language-flags";
import { RelativeTime } from "@/components/relative-time";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type BeaconState,
  RefreshIndicator,
  RefreshKind,
  useRefreshBeacon,
} from "@/components/refresh-beacon";
import { PlayerName } from "@/components/entity/player-name";
import { ScrollRail } from "@/components/scroll-rail";
import { cn } from "@/lib/utils";
import type { ClanFullInfo } from "@unicum.gg/core/wargaming/wot/clans/info";
import { ClanRole } from "@unicum.gg/wargaming";
import {
  type ClanMemberStats,
  type ClanRatings,
  LanguageSource,
} from "@unicum.gg/shared";
import {
  RATING_COLOR_CLASS,
  type RatingColor,
  prColor,
  rosterBoostRatio,
  winrateColor,
  wn7Color,
  wn8Color,
  wnxColor,
  wtrColor,
} from "@unicum.gg/shared";
import { type Region } from "@unicum.gg/wargaming";

const DAY_FORMAT = "d MMM yyyy";
const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
} as const;

type MetricCell = {
  label: string;
  /** The full name, when the column shows a shorter one. */
  hint?: string;
  value: string;
  color: RatingColor | null;
};

type MetricSet = {
  wn7: MetricCell;
  wn8: MetricCell;
  wnx: MetricCell;
};

/** The lifetime set adds Wargaming's two, which have no 30-day value. */
type LifetimeMetricSet = MetricSet & { pr: MetricCell; wtr: MetricCell };

function metricCell(
  num: NumberFormatter,
  label: string,
  value: number | null,
  color: (v: number) => RatingColor,
): MetricCell {
  return {
    label,
    value: value === null ? "—" : num(INT_FORMAT).format(value),
    color: value === null ? null : color(value),
  };
}

function computeMetrics(
  num: NumberFormatter,
  r: ClanRatings,
): {
  recent: MetricSet;
  lifetime: LifetimeMetricSet;
  avgWinrate: MetricCell;
} {
  return {
    recent: {
      wn7: metricCell(num, "Avg WN7 · 30d", r.recent.wn7, wn7Color),
      wn8: metricCell(num, "Avg WN8 · 30d", r.recent.wn8, wn8Color),
      wnx: metricCell(num, "Avg WNX · 30d", r.recent.wnx, wnxColor),
    },
    lifetime: {
      wn7: metricCell(num, "Avg WN7", r.lifetime.wn7, wn7Color),
      wn8: metricCell(num, "Avg WN8", r.lifetime.wn8, wn8Color),
      wnx: metricCell(num, "Avg WNX", r.lifetime.wnx, wnxColor),
      // `?? null`: a payload cached before the two were served lacks them.
      pr: metricCell(num, "Avg PR", r.lifetime.pr ?? null, prColor),
      wtr: metricCell(num, "Avg WTR", r.lifetime.wtr ?? null, wtrColor),
    },
    avgWinrate: {
      // The short form fits the column's width in every language, the long
      // one is on hover.
      label: "Avg WR",
      hint: "Avg winrate",
      value:
        r.avgWinrate === null
          ? "—"
          : `${num(PCT_FORMAT).format(r.avgWinrate)}%`,
      color: r.avgWinrate === null ? null : winrateColor(r.avgWinrate / 100),
    },
  };
}

export function ClanHeader(
  props:
    | { loading: true; region: Region; tag: string; color: string }
    | {
        region: Region;
        clan: ClanFullInfo;
        members: ClanMemberStats[];
        ratings: ClanRatings;
        /** Podium positions from the overview payload; empty for nearly every
         * clan, so the cluster usually renders nothing. */
        badges: ClanRankBadgeData[];
        tournamentWins: number;
        tournamentFeaturedWins: number;
        tournamentBestTitle: string | null;
      },
) {
  const { num } = useFormat();
  const loading = "loading" in props;
  // Run the beacon once here (the header renders its meta line twice, for the
  // desktop and mobile layouts); both InfoRows render the indicator from this
  // shared state so we don't fire duplicate enqueues. Called unconditionally
  // (rules of hooks); a null `updatedAt` while loading is a no-op.
  const beacon = useRefreshBeacon(
    RefreshKind.Clan,
    props.region,
    loading ? props.tag : props.clan.tag,
    loading ? null : props.clan.updatedAt,
  );
  const supporters = useClanSupporters(
    props.region,
    loading ? props.tag : props.clan.tag,
    !loading && !props.clan.isDisbanded,
  );
  const { data: session } = useSession();

  if (loading) {
    return <ClanHeaderSkeleton tag={props.tag} color={props.color} />;
  }

  const { region, clan, members, ratings } = props;
  const metrics = computeMetrics(num, ratings);
  // Same roster-level boost share the stronghold boards flag, computed from the
  // current members so the clan page carries the warning too.
  const boostRatio = rosterBoostRatio(members);
  // A signed-in member of this clan is shown the muted supporter crest while
  // nobody supports yet, as a player is shown theirs on their own page.
  const wg = wgIdentityFromEmail(session?.user?.email);
  const viewerIsMember =
    !!wg &&
    wg.region === region &&
    !clan.isDisbanded &&
    members.some((m) => m.accountId === wg.accountId);
  return (
    <header className="flex flex-col sm:flex-row sm:items-stretch">
      <div className="flex items-stretch sm:contents">
        {clan.emblem && (
          <div className="flex size-24 shrink-0 items-center justify-center border-r border-fd-border p-3">
            <Image
              src={clan.emblem}
              alt={`${clan.tag} emblem`}
              width={195}
              height={195}
              className="size-full object-contain"
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-2 sm:h-16 sm:flex-none sm:py-0">
            <h1
              className={cn(
                "min-w-0 font-heading font-bold tracking-tight",
                // Struck through for a clan that has ended, the way a name no
                // longer in use is struck anywhere else. The page around it is
                // drained of colour (see the clan page's wrapper), which says
                // archive, and this says which name the archive is of: nobody
                // plays under this tag any more, and WG has freed it for the
                // next clan that wants it.
                clan.isDisbanded && "text-muted-foreground",
              )}
            >
              <AutoFitText maxPx={36} minPx={18} allowWrap className="w-full">
                {/* The strike goes on the tag itself rather than on the `h1`:
                    `AutoFitText` measures its content inside an
                    `overflow-hidden` block, which stops the heading's own
                    decoration from being drawn across it. */}
                <ClanTag
                  tag={clan.tag}
                  color={clan.color}
                  name={clan.name}
                  nameClassName="ml-2"
                  className={cn(clan.isDisbanded && "line-through")}
                />
              </AutoFitText>
            </h1>
            {/* Outside the `AutoFitText`: it scales its contents to fill the
                width, which would stretch the crests along with the tag. Size
                24 matches the player header's identity crests.

                The `h1` deliberately has no `flex-1`: growing it to fill the bar
                would strand the crests next to the buttons instead of the name.
                It keeps `min-w-0` so a long clan name still shrinks it, which is
                what `AutoFitText` measures to scale the title down. */}
            <ClanBadges
              badges={props.badges}
              region={region}
              tag={clan.tag}
              tournamentWins={props.tournamentWins}
              tournamentFeaturedWins={props.tournamentFeaturedWins}
              tournamentBestTitle={props.tournamentBestTitle}
              supporters={supporters}
              supporterInvite={viewerIsMember}
              size={24}
            />
            <RosterBoostBadge boostRatio={boostRatio} />
            <span className="ml-auto flex shrink-0 items-center gap-3">
              <CompareWithButton region={region} current={clan.tag} />
              <MatchButton region={region} member={viewerIsMember} />
              <ClanActionsMenu
                region={region}
                clan={{
                  id: clan.id,
                  tag: clan.tag,
                  name: clan.name,
                  color: clan.color,
                  membersCount: clan.membersCount,
                  emblem: clan.emblem,
                  isDisbanded: clan.isDisbanded,
                }}
              />
            </span>
          </div>
          <InfoRow
            region={region}
            clan={clan}
            members={members}
            beacon={beacon}
            className="hidden h-8 sm:flex"
            flagWrapperClassName="h-full"
          />
        </div>
      </div>
      <InfoRow
        region={region}
        clan={clan}
        members={members}
        beacon={beacon}
        className="flex min-h-8 sm:hidden"
        flagWrapperClassName="h-6 self-end"
      />
      <div className="flex border-t border-fd-border sm:contents sm:border-t-0">
        {/* The 30-day column is WN only and follows the reader's WN fallback:
            a clan's PR or WTR has no 30-day value. */}
        <MetricColumn metric={metrics.recent.wn7} wnCol="wn7" />
        <MetricColumn metric={metrics.recent.wn8} wnCol="wn8" />
        <MetricColumn metric={metrics.recent.wnx} wnCol="wnx" />
        <MetricColumn metric={metrics.lifetime.wn7} ratingCol="wn7" />
        <MetricColumn metric={metrics.lifetime.wn8} ratingCol="wn8" />
        <MetricColumn metric={metrics.lifetime.wnx} ratingCol="wnx" />
        <MetricColumn metric={metrics.lifetime.pr} ratingCol="pr" />
        <MetricColumn metric={metrics.lifetime.wtr} ratingCol="wtr" />
        <MetricColumn metric={metrics.avgWinrate} />
      </div>
    </header>
  );
}

function MetricColumn({
  metric,
  ratingCol,
  wnCol,
}: {
  metric: MetricCell;
  ratingCol?: string;
  wnCol?: string;
}) {
  const { t: tStats } = useStatLabels();
  return (
    <div
      data-rating-col={ratingCol}
      data-rating-wn-col={wnCol}
      className="flex flex-1 flex-col border-l border-fd-border max-sm:first:border-l-0 sm:w-32 sm:flex-none sm:shrink-0"
    >
      {/* One line, like every table head on the site: a label too long for
          the column is cut and named in full on hover rather than wrapping. */}
      <Hint content={statLabel(metric.hint ?? metric.label, tStats)}>
        <div className="truncate px-4 py-2 text-center text-xs text-muted-foreground">
          {statLabel(metric.label, tStats)}
        </div>
      </Hint>
      <div
        className={cn(
          "flex flex-1 items-center justify-center border-t border-fd-border text-xl font-semibold tabular-nums",
          metric.color && RATING_COLOR_CLASS[metric.color],
        )}
      >
        {metric.value}
      </div>
    </div>
  );
}

function InfoRow({
  region,
  clan,
  members,
  beacon,
  className,
  flagWrapperClassName,
}: {
  region: Region;
  clan: ClanFullInfo;
  members: ClanMemberStats[];
  beacon: BeaconState;
  className?: string;
  flagWrapperClassName?: string;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/clans/detail/header");
  const commanderName =
    members.find((m) => m.role === ClanRole.Commander)?.name ?? clan.leaderName;
  return (
    <div className={cn("border-t border-fd-border", className)}>
      {/* Scrolled rather than wrapped from `sm` up: the row is boxed in by the
          rating columns beside it, and a second line pushes the whole page
          down. Below `sm` the header stacks and the row wraps as before, since
          a phone has the height and not the width. */}
      <ScrollRail
        compact
        containerClassName="flex-1"
        className="flex flex-col items-start gap-y-0.5 px-4 py-1 text-xs text-muted-foreground sm:flex-row sm:flex-nowrap sm:items-center sm:gap-x-2 sm:py-0 sm:whitespace-nowrap"
      >
        <span>
          <span className="font-medium">{t("members")}</span>{" "}
          {clan.membersCount}
        </span>
        <span className="hidden sm:inline">·</span>
        <span>
          <span className="font-medium">{t("created")}</span>{" "}
          {format(clan.createdAt, DAY_FORMAT, { locale: dateLocale(locale) })}{" "}
          by{" "}
          <PlayerName
            region={region}
            player={{ nickname: clan.creatorName }}
            className="inline-flex align-baseline"
          />
        </span>
        <span className="hidden sm:inline">·</span>
        <span>
          <span className="font-medium">{t("commander")}</span>{" "}
          <PlayerName
            region={region}
            player={{ nickname: commanderName }}
            className="inline-flex align-baseline"
          />
        </span>
        {clan.isDisbanded && (
          <>
            <span className="hidden sm:inline">·</span>
            {/* Outlined rather than merely red. The page around it is drained of
                colour (see the clan page's wrapper), so a marker that reads by
                hue alone reads as nothing, and this is the one line that says
                why everything else is grey. The border carries it instead.
                Deliberately not `uppercase`: this string is translated into 36
                languages and CSS capitalisation drops the accents in several of
                them. */}
            <span className="rounded border border-destructive/60 px-1.5 font-medium text-destructive">
              {t("disbanded")}
            </span>
          </>
        )}
        {clan.updatedAt && (
          <>
            <span className="hidden sm:inline">·</span>
            <span>
              <span className="font-medium">{t("updated")}</span>{" "}
              <RelativeTime
                date={clan.updatedAt}
                title={format(clan.updatedAt, "d MMM yyyy 'at' HH:mm:ss", {
                  locale: dateLocale(locale),
                })}
              />
            </span>
          </>
        )}
        <RefreshIndicator {...beacon} />
      </ScrollRail>
      {clan.languages.length > 0 && (
        <div className={cn("flex shrink-0 items-center", flagWrapperClassName)}>
          <LanguageFlags
            languages={clan.languages}
            size="l"
            source={LanguageSource.Declared}
            region={region}
          />
        </div>
      )}
    </div>
  );
}

/** The loading twin: real [tag] + the same emblem / meta / metric columns as
 * placeholders. The size-24 emblem and the h1 row set the header height, so it
 * matches the loaded header. */
function ClanHeaderSkeleton({ tag, color }: { tag: string; color: string }) {
  // The metric columns, tagged for the rating-column toggle like the real ones
  // (recent wn7/8/x on the WN fallback, lifetime wn7/8/x/pr/wtr on the
  // reader's pick, avg winrate untagged).
  const ratingCols: { ratingCol?: string; wnCol?: string }[] = [
    { wnCol: "wn7" },
    { wnCol: "wn8" },
    { wnCol: "wnx" },
    { ratingCol: "wn7" },
    { ratingCol: "wn8" },
    { ratingCol: "wnx" },
    { ratingCol: "pr" },
    { ratingCol: "wtr" },
    {},
  ];
  const metaRow = (className: string) => (
    <div className={cn("border-t border-fd-border", className)}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 px-4 py-1 text-xs sm:py-0">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-44" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  );
  return (
    <header className="flex flex-col sm:flex-row sm:items-stretch">
      <div className="flex items-stretch sm:contents">
        <div className="flex size-24 shrink-0 items-center justify-center border-r border-fd-border p-3">
          <Skeleton className="size-full rounded-md" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-2 sm:h-16 sm:flex-none sm:py-0">
            <h1 className="flex min-w-0 flex-1 items-center font-heading text-2xl font-bold tracking-tight sm:text-4xl">
              <span className="shrink-0">
                <ClanTag tag={tag} color={color} />
              </span>
              {/* The clan name isn't known before the fetch — placeholder next
                  to the real [tag], like the loaded `[TAG] Name`. */}
              <Skeleton className="ml-2 h-6 w-48 max-w-full sm:h-8" />
            </h1>
            {/* The compare + actions triggers are 28px square icon buttons. */}
            <Skeleton className="size-7 rounded-md" />
            <Skeleton className="size-7 rounded-md" />
          </div>
          {metaRow("hidden h-8 sm:flex")}
        </div>
      </div>
      {metaRow("flex min-h-8 sm:hidden")}
      <div className="flex border-t border-fd-border sm:contents sm:border-t-0">
        {ratingCols.map((c, i) => (
          <div
            key={i}
            data-rating-col={c.ratingCol}
            data-rating-wn-col={c.wnCol}
            className="flex flex-1 flex-col border-l border-fd-border max-sm:first:border-l-0 sm:w-32 sm:flex-none sm:shrink-0"
          >
            <div className="flex justify-center px-4 py-2">
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="flex flex-1 items-center justify-center border-t border-fd-border">
              <Skeleton className="h-6 w-12" />
            </div>
          </div>
        ))}
      </div>
    </header>
  );
}
