"use client";

import { ArrowSquareOutIcon, DiscordLogoIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { calendarKind, calendarTitle, isCalendarMoment } from "@unicum.gg/shared";
import type { z } from "zod";
import type { CalendarResponse } from "@/app/api/[region]/calendar/schema.api";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import { useDisplayZone } from "@/components/servers/use-display-zone";
import { cn } from "@/lib/utils";
import { formatDay, formatRelative, formatWhen } from "./format";

export type CalendarEntry = z.infer<typeof CalendarResponse>["entries"][number];

/** The widget's own colour tokens, as the accent each entry is drawn in. */
export const ENTRY_ACCENT: Record<string, string> = {
  green: "bg-emerald-500",
  azure: "bg-sky-500",
  yellow: "bg-amber-400",
  red: "bg-red-500",
  orange: "bg-orange-500",
  purple: "bg-violet-500",
};
export const entryAccent = (color: string) => ENTRY_ACCENT[color] ?? "bg-fd-muted-foreground";

export const discordEventUrl = (eventId: string) =>
  `https://discord.com/events/1512415714982625420/${eventId}`;

/** The countdown line: when it starts, when it ends, or that it is over. */
function useStatus(entry: CalendarEntry, now: Date): string {
  const { t } = useTranslation("components/calendar/entry-card");
  const { locale } = useFormat();
  const start = entry.start.getTime() - now.getTime();
  const end = entry.end.getTime() - now.getTime();
  if (isCalendarMoment(entry.start, entry.end)) {
    return start > 0
      ? t("status.lands", { when: formatRelative(start, locale) })
      : t("status.landed", { when: formatRelative(start, locale) });
  }
  if (start > 0) return t("status.starts", { when: formatRelative(start, locale) });
  if (end > 0) return t("status.ends", { when: formatRelative(end, locale) });
  return t("status.ended", { when: formatRelative(end, locale) });
}

export function CalendarEntryCard({
  entry,
  now,
  fullText = false,
}: {
  entry: CalendarEntry;
  now: Date;
  /** The entry's whole text rather than its first paragraph clamped to two
   * lines: on a month's page, where the text is what the page is read for. */
  fullText?: boolean;
}) {
  const { t } = useTranslation("components/calendar/entry-card");
  const { locale } = useFormat();
  const zone = useDisplayZone();
  const status = useStatus(entry, now);
  const moment = isCalendarMoment(entry.start, entry.end);
  const live = !moment && entry.start <= now && entry.end > now;
  const over = entry.end <= now;
  const title = calendarTitle(entry.titles, locale, entry.title);
  const description = calendarTitle(entry.descriptions, locale, "");
  const image = entry.banner ?? entry.thumbnail;
  // The end is exclusive, so an all-day entry's last day is the one before.
  const lastDay = new Date(entry.end.getTime() - 1);
  const when = entry.allDay
    ? lastDay.toISOString().slice(0, 10) === entry.start.toISOString().slice(0, 10)
      ? formatDay(entry.start, locale)
      : `${formatDay(entry.start, locale)} → ${formatDay(lastDay, locale)}`
    : moment
      ? `${formatWhen(entry.start, zone, locale)}${zone === "UTC" ? " UTC" : ""}`
      : `${formatWhen(entry.start, zone, locale)} → ${formatWhen(entry.end, zone, locale)}${zone === "UTC" ? " UTC" : ""}`;
  const external = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden border-fd-border bg-fd-card sm:flex-row",
        over && "opacity-70",
      )}
    >
      {image ? (
        <div className="relative block aspect-[1022/360] shrink-0 overflow-hidden bg-fd-secondary sm:w-72">
          <Image src={image} alt="" fill sizes="(min-width: 640px) 18rem, 100vw" className="object-cover" />
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium uppercase tracking-wide text-fd-muted-foreground">
            <span className={cn("size-2 rounded-full", entryAccent(entry.color))} />
            {t(`kind.${calendarKind(entry.icon)}`)}
          </span>
          {live ? (
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-500">
              {t("live")}
            </span>
          ) : null}
          <span className="text-fd-muted-foreground">{status}</span>
        </div>
        <h3 className="font-heading text-lg font-semibold leading-snug">
          {entry.link ? (
            <a href={entry.link} {...external} className="hover:underline">
              {title}
            </a>
          ) : (
            title
          )}
        </h3>
        <p className="text-sm text-fd-muted-foreground">{when}</p>
        {description && fullText ? (
          <div className="flex flex-col gap-2 text-sm text-fd-muted-foreground">
            {description.split("\n\n").map((paragraph, i) => (
              <p key={i} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        ) : description ? (
          <p className="line-clamp-2 text-sm text-fd-muted-foreground">
            {description.split("\n\n")[0]}
          </p>
        ) : null}
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
          {entry.link ? (
            <a
              href={entry.link}
              {...external}
              className="inline-flex items-center gap-1 text-fd-muted-foreground hover:text-fd-foreground"
            >
              <ArrowSquareOutIcon className="size-4" />
              {t("read-the-news")}
            </a>
          ) : null}
          {entry.discordEventId && !over ? (
            <a
              href={discordEventUrl(entry.discordEventId)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-fd-muted-foreground hover:text-fd-foreground"
            >
              <DiscordLogoIcon className="size-4 text-[#5865F2]" />
              {t("remind-me")}
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
