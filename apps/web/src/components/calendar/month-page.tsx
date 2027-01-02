import { calendarMonthKey, type CalendarMonth } from "@unicum.gg/shared";
import { REGION_EMOJI, REGION_LABEL, type ServedRegion } from "@unicum.gg/wargaming";
import { cache } from "react";
import type { z } from "zod";
import type { CalendarResponse } from "@/app/api/[region]/calendar/schema.api";
import { DiscordOffer } from "@/components/discord/offer";
import { DiscordOfferKind } from "@/components/discord/offer-kind";
import { Interpolate } from "@/components/interpolate";
import Link from "@/components/link";
import { Panel, PanelContent, PanelSeparator } from "@/components/panel";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { buildSafe, unicum } from "@/services/sdk";
import { CalendarArchive } from "./archive";
import { CalendarEventsJsonLd } from "./events-json-ld";
import { formatMonth } from "./format";
import { featuredEntry } from "./index";
import { CalendarMonthBoard } from "./month-board";

type Calendar = z.infer<typeof CalendarResponse>;

/**
 * One month of a region's calendar, in the reader's language. Shared by the
 * page and its metadata, which read the same entries (the SDK loopback runs an
 * identical call once per render pass, and `cache` keeps this wrapper to one).
 */
export const loadCalendarMonth = cache(
  async (region: ServedRegion, locale: string, month: CalendarMonth): Promise<Calendar> =>
    (await buildSafe(
      () =>
        unicum.region(region).calendar({ language: locale, month: calendarMonthKey(month) }),
      { region, recordedSince: null, entries: [] },
    )) as Calendar,
);

/** "December 2026", in the reader's language. A month is a UTC month (see
 * `@unicum.gg/shared` `calendar-month`), so it is named in UTC too. */
export const calendarMonthLabel = (month: CalendarMonth, locale: string) =>
  formatMonth(new Date(Date.UTC(month.year, month.month - 1, 1)), "UTC", locale);

/**
 * A month's page (`/calendar/2026/12`): the month as a grid, every entry of it
 * with Wargaming's own text, and every other month one click away.
 *
 * What the calendar itself cannot be, since it opens on today: an address for
 * "what ran in December", which is what a reader searches for and what the
 * portal forgets a week later.
 */
export async function CalendarMonthView({
  region,
  locale,
  month,
}: {
  region: ServedRegion;
  locale: string;
  month: CalendarMonth;
}) {
  const [{ t }, { t: tIndex }, calendar] = await Promise.all([
    getTranslation("components/calendar/month-page", locale),
    getTranslation("components/calendar/index", locale),
    loadCalendarMonth(region, locale, month),
  ]);
  const label = REGION_LABEL[region];
  const monthLabel = calendarMonthLabel(month, locale);
  const renderedAt = new Date();

  return (
    <div className="mx-auto w-full max-w-7xl">
      <CalendarEventsJsonLd
        entries={calendar.entries}
        renderedAt={renderedAt}
        locale={locale}
        description={tIndex("event-description", { label })}
      />
      <Panel>
        <PanelContent className="px-4 py-12 text-center">
          <div className="mb-2 text-sm uppercase tracking-wide text-fd-muted-foreground">
            <Link href={ROUTES.CALENDAR(region)} className="hover:text-fd-foreground">
              {REGION_EMOJI[region]} {label} · {t("back")}
            </Link>
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            <Interpolate
              template={t("title")}
              values={{ month: <span className="text-brand">{monthLabel}</span> }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {calendar.entries.length > 0
              ? t("intro", { label, month: monthLabel })
              : t("intro-empty", { label, month: monthLabel })}
          </p>
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <CalendarMonthBoard
        entries={calendar.entries}
        region={region}
        month={month}
        renderedAt={renderedAt}
        recordedSince={calendar.recordedSince}
      />

      <PanelSeparator />
      <CalendarArchive region={region} locale={locale} renderedAt={renderedAt} current={month} />

      <PanelSeparator />
      <Panel>
        <DiscordOffer
          kind={DiscordOfferKind.Events}
          name=""
          region={region}
          // One of the month's own entries: what is on now and ends first, else
          // the next to start, else the last one, which on a past month is how
          // the bot announced it then.
          event={featuredEntry(calendar.entries, renderedAt)}
        />
      </Panel>
    </div>
  );
}
