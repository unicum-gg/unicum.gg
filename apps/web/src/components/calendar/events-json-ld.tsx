import { CalendarKind, calendarKind, calendarTitle } from "@unicum.gg/shared";
import { JsonLd } from "@/components/json-ld";
import { calendarEventSchema } from "@/lib/schema-org";
import type { CalendarEntry } from "./entry-card";

/** The kinds that are events in Google's sense: something one attends, here
 * by playing or watching. A Specials entry is a sale and never qualifies. */
const MARKED_UP = new Set([
  CalendarKind.Event,
  CalendarKind.Competitive,
  CalendarKind.Livestream,
]);

/**
 * The structured data of a calendar page: the events, tournaments and
 * broadcasts still to come or running, with a page to send the reader to.
 * Never the sales, updates or Battle Pass seasons, which Google does not accept
 * as events (see `calendarEventSchema`), and never the past, which no search
 * result shows. Shared by the calendar and its month pages, so the two cannot
 * mark up the same entry two ways.
 */
export function CalendarEventsJsonLd({
  entries,
  renderedAt,
  locale,
  description,
}: {
  entries: CalendarEntry[];
  renderedAt: Date;
  locale: string;
  description: string;
}) {
  const events = entries.filter(
    (entry): entry is typeof entry & { link: string } =>
      MARKED_UP.has(calendarKind(entry.icon)) && entry.end > renderedAt && entry.link !== null,
  );
  return (
    <>
      {events.map((entry) => (
        <JsonLd
          key={entry.id}
          data={calendarEventSchema({
            name: calendarTitle(entry.titles, locale, entry.title),
            start: entry.start,
            end: entry.end,
            allDay: entry.allDay,
            link: entry.link,
            image: entry.banner ?? entry.thumbnail,
            description,
          })}
        />
      ))}
    </>
  );
}
