// Pure time/timezone helpers shared by the boost workflow card and its pieces.

export const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// The two `Intl` uses in this file are not date formatting and have no
// `date-fns` equivalent: one reads the browser's IANA zone name, the other
// reads a GMT offset token. Everything that PRINTS a date on this site goes
// through `date-fns`.
export const browserTz = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
  } catch {
    return "Europe/Paris";
  }
};

export const tzLabel = (tz: string): string => {
  try {
    // Fixed rather than the reader's locale, and deliberately: what is read
    // out of this is the shortOffset token ("GMT+2"), which every locale
    // renders the same way, and the label it goes into is a timezone id.
    const offset = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    return offset ? `${tz} (${offset})` : tz;
  } catch {
    return tz;
  }
};

/** Wraps past midnight, so a window end stored as 1560 reads 02:00. */
export const toHHMM = (min: number): string => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export const fromHHMM = (s: string): number => {
  const [h, m] = s.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

// Render an ISO instant as a wall clock in a specific timezone (the workflow's),
// not the viewer's browser timezone.
export const clockTime = (iso: string, tz: string): string =>
  new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: tz,
  });

/**
 * The stored end of a window from the two clock times an officer picked. An end
 * at or before the start runs into the next day, so 16:00 to 00:00 ends at
 * midnight (1440), 16:00 to 02:00 at 02:00 the day after (1560), and equal
 * times are a whole day.
 */
export const windowEndFrom = (startMin: number, endClock: number): number =>
  endClock > startMin ? endClock : endClock + 1440;
