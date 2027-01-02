"use client";

import { useFormat } from "@/hooks/use-format";
import {
  ArrowsInSimpleIcon,
  ArrowsOutSimpleIcon,
  ChatCircleIcon,
  ChatCircleSlashIcon,
  TwitchLogoIcon,
  UsersIcon,
  XIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useLocale } from "@onruntime/translations/react";
import { languageDisplayName } from "@/lib/language-name";
import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import { RATING_METRIC_LABEL, type LiveStreamer, languageToCountryCode } from "@unicum.gg/shared";
import { AddChannelCta } from "@/components/home/add-channel-cta";
import { StreamSurface } from "@/components/home/stream-surface";
import { usePeriod } from "@/hooks/use-period";
import { useTranslation } from "@/hooks/use-translation";
import { PeriodSelect } from "@/components/home/period-select";
import { GlossaryLabel } from "@/components/glossary/label";
import { PlayerName } from "@/components/entity/player-name";
import {
  StreamRow,
  streamValue,
} from "@/components/home/stream-row";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelTitle,
} from "@/components/panel";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import APP from "@/constants/app";
import { useRatingMetric } from "@/hooks/use-rating-metric";
import { useLiveStreamers } from "@/hooks/use-live-streamers";
import { ScrollRail } from "@/components/scroll-rail";
import { cn } from "@/lib/utils";
import { SearchBarTrigger } from "@/components/search/trigger";
import { StreamChat } from "./stream-chat";
import type { Region } from "@unicum.gg/wargaming";
import { Hint } from "@/components/hint";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

export function LiveStreams({
  initial,
  onHide,
}: {
  initial: LiveStreamer[];
  onHide?: () => void;
}) {
  const { num } = useFormat();
  const { t } = useTranslation("components/home/live-streams");
  // Deduped with every 🔴 badge on the page (same SWR key), SSR-seeded so the
  // rail paints without a flash.
  const streamers = useLiveStreamers(initial);

  const { metric } = useRatingMetric();
  const [period, setPeriod] = usePeriod();
  // Over the 30 days a PR or WTR pick reads WNX, which the heading names.
  const metricLabel = RATING_METRIC_LABEL[metric];

  const sorted = useMemo(
    () =>
      [...streamers].sort(
        (a, b) =>
          (streamValue(b, metric, period) ?? -1) -
          (streamValue(a, metric, period) ?? -1),
      ),
    [streamers, metric, period],
  );

  // The featured stream follows the top of the current sort (metric + period)
  // until the visitor explicitly picks one in the table; their pick then
  // sticks across re-sorts, and falls back to the top if that stream ends.
  const [selectedLogin, setSelectedLogin] = useState<string | null>(null);
  // Theater mode (desktop): drop the sidebar below the player so the stream
  // goes full width, YouTube-style. Desktop-only; mobile is always stacked.
  const [theater, setTheater] = useState(false);
  // Twitch chat for the active stream, closed by default (Twitch's own
  // video-with-chat layout cannot start collapsed, so the chat is a separate
  // embed iframe we toggle ourselves).
  const [chatOpen, setChatOpen] = useState(false);
  // Twitch's embed requires the exact host serving the page as `parent`, only
  // known client-side (covers unicum.gg and the 127.0.0.1 loopback in dev).
  // `useSyncExternalStore` reads it without a hydration mismatch: `null` on the
  // server and first client render, then the real hostname.
  const parent = useSyncExternalStore(
    () => () => {},
    () => window.location.hostname,
    () => null,
  );

  if (sorted.length === 0) return null;
  const active =
    (selectedLogin
      ? sorted.find((s) => s.twitchLogin === selectedLogin)
      : undefined) ?? sorted[0];

  // In the normal layout the chat REPLACES the streamers list, so closing it
  // reads as bringing the list back; in theater both are visible side by side.
  const chatLabel = chatOpen
    ? theater
      ? t("chat.hide")
      : t("chat.show-streamers")
    : t("chat.show");
  const chatIcon = chatOpen ? (
    theater ? (
      <ChatCircleSlashIcon className="size-4" />
    ) : (
      <UsersIcon className="size-4" />
    )
  ) : (
    <ChatCircleIcon className="size-4" />
  );

  const streamersTable = (
    <Table className="my-0! table-fixed [&_td]:min-w-0 [&_tr]:h-11">
      {/* Stuck to the top of the scrolling list: the whole table lives inside
          the rail now, so a plain header scrolled away and left the columns
          unlabelled. On the cells rather than the row, which is what every
          browser honours, and opaque so the rows do not read through it. */}
      <TableHeader className="[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-fd-background">
        <TableRow>
          <TableHead className="pl-4!">{t("player")}</TableHead>
          {/* Wide enough for the longest translation of "Viewers" rather than
              for the English word: at `w-20` the French "Spectateurs" was
              clipped mid-word by the `whitespace-nowrap` beside it. */}
          <TableHead className="w-28 whitespace-nowrap text-right!">
            {t("viewers")}
          </TableHead>
          <TableHead className="w-20 pr-4 text-right!">
            <GlossaryLabel label={metricLabel}>{metricLabel}</GlossaryLabel>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((s) => (
          <StreamRow
            key={s.twitchLogin}
            streamer={s}
            metric={metric}
            period={period}
            active={s.twitchLogin === active.twitchLogin}
            onSelect={() => setSelectedLogin(s.twitchLogin)}
          />
        ))}
      </TableBody>
    </Table>
  );
  return (
    <>
      <h1 className="sr-only">{t("heading", { name: APP.NAME })}</h1>
      <Panel className="flex flex-col">
        {/* Wrapping rather than squeezing: `justify-between` alone gave the
            title whatever the buttons left it, which on a phone was 131px of
            a 356px row and a heading four lines tall. */}
        <PanelHeader className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <PanelTitle>
            <span className="mr-2 text-[#eb0400]">●</span>
            {/* One word on a phone. The row has 356px for a 20px heading, a
                period pill whose longest translation is 196px of it, and two
                buttons, so the full sentence cannot fit beside them in any
                language: it wrapped to three lines, or to two once shortened
                to "Streaming now". Both ship and CSS picks one. */}
            <span className="hidden sm:inline">{t("title")}</span>
            <span className="sm:hidden">{t("title-short")}</span>{" "}
            <PeriodSelect period={period} onChange={setPeriod} />
          </PanelTitle>
          {/* `ms-auto` for the languages where even this wraps: the buttons
              then sit at the right of their own line rather than under the
              title, which reads as a row rather than as an accident. */}
          {/* The home's search bar when the rail holds the top of the page, on
              a phone only, for the hero's reason: from `sm` up the navbar has
              the same bar. Last and full width, so it takes a line of its own
              under the title rather than squeezing the buttons. */}
          <SearchBarTrigger className="order-last flex basis-full rounded-full sm:hidden" />
          <div className="ms-auto flex items-center gap-1.5">
            <AddChannelCta />
            {onHide ? (
              <Hint content={t("hide")}>
                <button
                  type="button"
                  onClick={onHide}
                  aria-label={t("hide")}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1.5 text-fd-muted-foreground transition-colors hover:bg-fd-secondary hover:text-fd-foreground"
                >
                  <XIcon className="size-4" />
                </button>
              </Hint>
            ) : null}
          </div>
        </PanelHeader>
        <PanelContent className="p-0">
          <div className={cn("flex flex-col", !theater && "lg:flex-row")}>
            {/* Featured player */}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="relative aspect-video w-full bg-black">
                <StreamSurface
                  channel={active.twitchLogin}
                  parent={parent}
                  thumbnailUrl={active.thumbnailUrl}
                  title={active.title}
                />
              </div>
              <div className="flex items-center gap-3 border-t border-fd-border p-4">
                <div className="min-w-0 flex-1">
                  <Hint content={active.title}>
                    <p className="truncate text-sm font-medium">
                      {active.title}
                    </p>
                  </Hint>
                  <p className="mt-0.5 truncate text-sm text-fd-muted-foreground">
                    {/* No live pill and no streamer crest here: the card IS
                        the stream, so both would say what the reader is already
                        looking at. */}
                    <PlayerName
                      region={active.region}
                      player={{
                        nickname: active.nickname,
                        clanTag: active.clanTag,
                        clanColor: active.clanColor,
                      }}
                      className="inline-flex align-baseline text-fd-foreground"
                    />
                    {" · "}
                    {t("viewer-count", {
                      count: num(INT_FORMAT).format(active.viewerCount),
                    })}
                    <StreamLanguageFlag
                      language={active.language}
                      region={active.region}
                    />
                  </p>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={() => setChatOpen((o) => !o)}
                        aria-pressed={chatOpen}
                        aria-label={chatLabel}
                        className="shrink-0"
                      >
                        {chatIcon}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">{chatLabel}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={() => setTheater((t) => !t)}
                        aria-pressed={theater}
                        aria-label={
                          theater ? t("theater.exit") : t("theater.enter")
                        }
                        className="hidden shrink-0 lg:inline-flex"
                      >
                        {theater ? (
                          <ArrowsInSimpleIcon className="size-4" />
                        ) : (
                          <ArrowsOutSimpleIcon className="size-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      {theater ? t("theater.exit") : t("theater.enter")}
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        asChild
                        variant="outline"
                        size="icon-sm"
                        className="shrink-0"
                      >
                        <a
                          href={`https://www.twitch.tv/${active.twitchLogin}`}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          aria-label={t("watch", {
                            nickname: active.nickname,
                          })}
                        >
                          <TwitchLogoIcon className="size-4" />
                        </a>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      {t("watch", { nickname: active.nickname })}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            {/* Sidebar. Normal layout: the live table, swapped for the active
                stream's Twitch chat when toggled (official standalone chat
                embed; switching streams swaps the iframe src). Theater: the
                full-width band below the player fits both, table on the left
                and chat on the right.

                The table and the chat hold the SAME slots in the tree in both
                layouts, and only their classes change. React remounts a node it
                finds in a new position, and remounting an iframe reloads it, so
                rendering the chat in a per-layout branch made entering theater
                mode wipe the chat history the reader was following. */}
            <div
              className={cn(
                "border-t border-fd-border",
                theater
                  ? "flex flex-col lg:flex-row"
                  : "lg:relative lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-l",
              )}
            >
              {/* Absolutely positioned (desktop, normal layout) so a long
                  streamer list can never stretch the panel past the player
                  column: the panel height is the video's, and the list scrolls
                  inside. It also keeps the height identical whether the table or
                  the chat is shown. */}
              <ScrollRail
                axis="y"
                // The native scrollbar cut a permanent grey bar through the
                // last column on Windows. The rail hides it and offers the
                // caret only while there is more of the list to reach, which is
                // the same affordance the tech tree and the header strips use.
                // Below `lg` nothing bounds it (the absolute box is desktop
                // only), so every live streamer stacked under the player and
                // pushed the page a screen down on a phone. Capped at the chat's
                // own `h-96`, so toggling the chat keeps the panel's height.
                containerClassName={cn(
                  "max-lg:max-h-96",
                  theater ? "min-w-0 flex-1" : "lg:absolute lg:inset-0",
                  !theater && chatOpen && "hidden",
                )}
                // The table primitive wraps itself in an `overflow-x-auto`
                // container, and a sticky header resolves against its nearest
                // SCROLLING ancestor: that wrapper, which does not scroll
                // vertically, so the header rode up with the rows. Opened here
                // so the rail's own box is what the header sticks to. Safe:
                // this table is `table-fixed` and never scrolls sideways.
                className="[&_[data-slot=table-container]]:overflow-visible"
                // Clear of the sticky header, which the arrow sat on top of.
                // The header row is `h-11`, plus the gap the other arrow keeps.
                backButtonClassName="top-13"
              >
                {streamersTable}
              </ScrollRail>
              <div
                className={cn(
                  theater &&
                    "border-t border-fd-border lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-l",
                  !theater && "lg:h-full",
                  !chatOpen && "hidden",
                )}
              >
                {parent ? (
                  <StreamChat
                    login={active.twitchLogin}
                    nickname={active.nickname}
                    parent={parent}
                    open={chatOpen}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </PanelContent>
      </Panel>
    </>
  );
}

/** The stream's spoken language (from Twitch) as a small inline flag. */
function StreamLanguageFlag({
  language,
  region,
}: {
  language: string;
  region: Region;
}) {
  const { locale } = useLocale();
  const { t: tr } = useTranslation("components/home/live-streams");
  // Tolerate payloads predating the field (stale SSE snapshots, old caches).
  const country = language ? languageToCountryCode(language, region) : null;
  if (!country) return null;
  const name = languageDisplayName(language, locale);
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Image
            src={`/flags/s/${country}.svg`}
            alt={tr("stream-language-alt", { name })}
            width={16}
            height={12}
            className="ml-2 inline-block rounded-[2px] align-baseline"
          />
        </TooltipTrigger>
        <TooltipContent side="top">{tr("stream-language", { name })}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
