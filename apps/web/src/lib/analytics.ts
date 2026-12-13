/**
 * A named event for Umami, the cookieless analytics that loads on every page in
 * production. Best effort by design: the tracker may be absent (development,
 * blocked, not loaded yet) and an event that is lost costs a count, never the
 * click it was counting.
 */
export function trackEvent(name: string, data?: Record<string, string | number>): void {
  try {
    const umami = (window as unknown as { umami?: { track?: (n: string, d?: object) => void } })
      .umami;
    umami?.track?.(name, data);
  } catch {
    // No tracker: nothing to count with.
  }
}
