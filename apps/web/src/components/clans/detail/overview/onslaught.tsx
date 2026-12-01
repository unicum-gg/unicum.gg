"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { TaggedTitle } from "@/components/clans/detail/tagged-title";
import { ClanOnslaughtMembers } from "@/components/clans/detail/overview/onslaught-members";
import { seasonName } from "@/components/game-name";
import Link from "@/components/link";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import { OnslaughtSeasonSelect } from "@/components/players/list/onslaught/season-select";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { unicum } from "@/services/sdk";
import { OnslaughtRank, onslaughtRankIcon } from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";

export type ClanOnslaughtData = Awaited<
  ReturnType<ReturnType<ReturnType<typeof unicum.region>["clans"]>["onslaught"]>
>;
type SeasonEntry = ClanOnslaughtData["history"][number];

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/**
 * The clan's Onslaught record: where it placed on the selected season's clan
 * board, every other season it placed in, and which of its players held a
 * place. Wargaming ranks players only, so all of it is read off our fold of
 * the player board by the clan each player wore on it, the same fold the clan
 * board shows, so the two cannot disagree.
 *
 * The season rides `?season=` like on the boards: the page is static, so the
 * newest season is in the HTML and another is fetched here.
 */
export function ClanOnslaughtTab({
  region,
  tag,
  address,
  color,
  basePath,
  initial,
}: {
  region: Region;
  tag: string;
  address: string;
  color: string;
  basePath: string;
  initial: ClanOnslaughtData | null;
}) {
  const { t } = useTranslation("components/clans/detail/overview/onslaught");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { t: tSeasons } = useTranslation("game/onslaught-seasons");
  const mode = tGame("player-modes.onslaught");
  const season = useSearchParams().get("season");
  const api = unicum.region(region).clans(address);

  const { data, isLoading } = useSWR(
    api.onslaught(season ?? undefined).url(),
    () => api.onslaught(season ?? undefined),
    {
      // The seed answers the newest season only, which is what a URL with no
      // `?season=` asks for.
      fallbackData: season ? undefined : (initial ?? undefined),
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  const selected = data?.season ?? null;
  const standing =
    data?.history.find((h) => h.eventId === selected?.eventId) ?? null;
  const others = (data?.history ?? []).filter(
    (h) => h.eventId !== selected?.eventId,
  );
  const latest = data?.seasons.find((s) => s.available)?.eventId ?? null;
  const name = (h: { seasonOrdinal: string | null; codename: string | null }) =>
    seasonName(h.seasonOrdinal, h.codename, tSeasons) ?? h.codename ?? "";
  const boardHref = (eventId: string) => {
    const base = ROUTES.CLANS_ONSLAUGHT(region);
    return eventId === latest
      ? base
      : `${base}?season=${encodeURIComponent(eventId)}`;
  };

  return (
    <>
      <PanelSeparator />
      <Panel className={cn("transition-opacity", isLoading && "opacity-60")}>
        <PanelHeader className="flex flex-wrap items-center justify-between gap-3">
          <PanelTitle>
            <TaggedTitle tag={tag} color={color}>
              {t("title", { mode })}
            </TaggedTitle>
          </PanelTitle>
          {data ? (
            <OnslaughtSeasonSelect
              seasons={data.seasons}
              current={selected?.eventId ?? null}
              region={region}
              path={`${basePath}/onslaught`}
            />
          ) : null}
        </PanelHeader>
        <PanelContent className="p-0">
          {!data ? (
            <div className="px-4 py-10 text-center text-sm text-fd-muted-foreground">
              {isLoading ? t("loading") : t("no-season")}
            </div>
          ) : standing && selected ? (
            <ClanOnslaughtStanding
              entry={standing}
              href={boardHref(standing.eventId)}
              seasonOrdinal={selected.seasonOrdinal}
              assetsRef={selected.assetsRef}
            />
          ) : (
            <div className="px-4 py-8 text-sm text-fd-muted-foreground">
              {selected
                ? t("no-place", { season: name(selected) })
                : t("no-season")}
            </div>
          )}
          {others.length > 0 ? (
            <ul className="divide-y divide-fd-border border-t border-fd-border">
              {others.map((h) => (
                <ClanOnslaughtPastSeason
                  key={h.eventId}
                  entry={h}
                  name={name(h)}
                  href={`${basePath}/onslaught${h.eventId === latest ? "" : `?season=${encodeURIComponent(h.eventId)}`}`}
                />
              ))}
            </ul>
          ) : null}
        </PanelContent>
      </Panel>
      {data && data.members.length > 0 && selected ? (
        <ClanOnslaughtMembers
          region={region}
          members={data.members}
          elitePosition={selected.elitePosition}
          masterPosition={selected.masterPosition}
          seasonOrdinal={selected.seasonOrdinal}
          assetsRef={selected.assetsRef}
        />
      ) : null}
    </>
  );
}

/** The clan's place on the selected season, given the room a placing deserves. */
function ClanOnslaughtStanding({
  entry,
  href,
  seasonOrdinal,
  assetsRef,
}: {
  entry: SeasonEntry;
  href: string;
  seasonOrdinal: string | null;
  assetsRef: string | null;
}) {
  const { t } = useTranslation("components/clans/detail/overview/onslaught");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { num } = useFormat();
  const fmt = num(INT_FORMAT);
  const icon = (rank: OnslaughtRank) => (
    <Image
      src={onslaughtRankIcon(rank, seasonOrdinal, assetsRef, 40)}
      alt=""
      width={16}
      height={16}
      className="h-4 w-4"
    />
  );
  const figures: { label: React.ReactNode; value: string }[] = [
    { label: t("ranked"), value: fmt.format(entry.ranked) },
    {
      label: (
        <span className="inline-flex items-center gap-1.5">
          {icon(OnslaughtRank.Legend)}
          {tGame(`onslaught-tiers.${OnslaughtRank.Legend}`)}
        </span>
      ),
      value: fmt.format(entry.legends),
    },
    {
      label: (
        <span className="inline-flex items-center gap-1.5">
          {icon(OnslaughtRank.Champion)}
          {tGame(`onslaught-tiers.${OnslaughtRank.Champion}`)}
        </span>
      ),
      value: fmt.format(entry.champions),
    },
    { label: t("avg-rating"), value: fmt.format(entry.avg_rating) },
    { label: t("battles"), value: fmt.format(entry.battles) },
  ];

  return (
    <>
      <div className="flex flex-wrap items-baseline gap-3 p-4">
        <Link
          href={href}
          className="text-2xl font-semibold tabular-nums hover:underline"
          title={t("see-board")}
        >
          #{fmt.format(entry.place)}
        </Link>
        <span className="text-sm text-fd-muted-foreground">
          {t("of-clans", { count: fmt.format(entry.clans) })}
        </span>
      </div>
      <dl className="grid grid-cols-2 border-t border-fd-border sm:grid-cols-5">
        {figures.map((f, i) => (
          <div
            key={i}
            className="flex flex-col gap-1 border-fd-border px-4 py-3 not-last:border-r max-sm:even:border-r-0"
          >
            <dt className="text-xs text-fd-muted-foreground">{f.label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Another season the clan placed in, one line, leading to that season. */
function ClanOnslaughtPastSeason({
  entry,
  name,
  href,
}: {
  entry: SeasonEntry;
  name: string;
  href: string;
}) {
  const { t } = useTranslation("components/clans/detail/overview/onslaught");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { num } = useFormat();
  const fmt = num(INT_FORMAT);
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
      <Link href={href} className="hover:underline">
        {name}
      </Link>
      <span className="tabular-nums text-fd-muted-foreground">
        {t("past", {
          place: fmt.format(entry.place),
          clans: fmt.format(entry.clans),
          ranked: fmt.format(entry.ranked),
          legends: fmt.format(entry.legends),
          legend: tGame(`onslaught-tiers.${OnslaughtRank.Legend}`),
        })}
      </span>
    </li>
  );
}
