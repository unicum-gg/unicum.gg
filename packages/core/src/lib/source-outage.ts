import { WargamingApiError } from "@unicum.gg/wargaming";

/** Wargaming's own code for "the service behind this method is not answering". */
const SOURCE_NOT_AVAILABLE = "SOURCE_NOT_AVAILABLE";

/**
 * Consecutive refusals before a source counts as down.
 *
 * Three rather than one, because one refusal is exactly what the transport's
 * retry ladder is for: the code is in `RETRIABLE_WG_CODES` precisely because a
 * single `SOURCE_NOT_AVAILABLE` is usually a blip that the next attempt gets
 * through. Three in a row on one realm is a service that is down.
 */
const THRESHOLD = 3;

/**
 * How long a source stays skipped before one caller probes it again.
 *
 * Half an hour, so the steady state of a day-long outage is one probe per
 * thirty minutes (about 110s of ladder) instead of one per call. Longer would
 * be cheaper still and is deliberately not taken: what this gates is clan
 * Global Map data, whose own sampling cadence is hours, so half an hour is
 * already well inside the freshness nobody can observe.
 */
const OPEN_MS = 30 * 60 * 1000;

type Gate = { failures: number; openUntil: number };

/** Per-key state, in process. */
const gates = new Map<string, Gate>();

function isSourceDown(err: unknown): boolean {
  return err instanceof WargamingApiError && err.code === SOURCE_NOT_AVAILABLE;
}

/**
 * Call `call`, unless the source behind it has just told us it is down.
 *
 * **Why this exists, measured on 2026-12-01.** `SOURCE_NOT_AVAILABLE` is
 * retriable in the transport, which is right for one call and wrong for a
 * source that is out: each attempt then spends the whole ladder, 110 seconds
 * of delays over six attempts, before the caller's own `catch` turns it into
 * the absent value it was always going to be. The clan refresh drain asks for
 * a clan's Global Map once per clan, so with China's Global Map off the drain
 * ran at 2.7 minutes per clan (143 clans in 381 minutes, against EU's 646 in
 * fifteen) and had written 68 of a 32,319-clan queue, a pace that finishes in
 * about sixty days.
 *
 * **A gate rather than a guard on the region.** The realm that has no Global
 * Map today is not a realm that never will: this is an upstream outage, the
 * same code `wgn/servers/info` answered on all three other realms for
 * fourteen days in October before returning on its own. A
 * `if (region === CN) return null` would fix the pace and then quietly keep
 * the section dark for however long it takes somebody to remember it, which
 * is the one failure mode nothing here would report. This reopens itself.
 *
 * It reacts to Wargaming's own code and to nothing else. A timeout, a reset
 * or a 5xx is a network event, which is what the ladder is for and which
 * clears without anybody deciding anything, so those are rethrown untouched
 * and never count towards an outage.
 *
 * `null` means "no answer, treat it as absent", whether that is because the
 * source refused or because it is being skipped. A caller that needs to tell
 * those apart wants a different helper.
 *
 * In process rather than in Redis, since nothing needs to agree across
 * instances: the cost of a restart is one extra probe, and a gate that leans
 * on a store has a way of failing that a plain Map does not.
 */
export async function callUnlessSourceDown<T>(
  key: string,
  call: () => Promise<T>,
): Promise<T | null> {
  const gate = gates.get(key);
  const now = Date.now();
  if (gate && gate.openUntil > now) return null;
  // Half-open: the first caller past the window probes on everybody's behalf,
  // and the window is pushed forward BEFORE the call so the callers arriving
  // during those 110 seconds keep short-circuiting rather than all probing.
  if (gate && gate.openUntil > 0) gate.openUntil = now + OPEN_MS;

  try {
    const result = await call();
    if (gate) {
      gates.delete(key);
      if (gate.openUntil > 0) {
        console.log(`[source-outage] ${key} is answering again`);
      }
    }
    return result;
  } catch (err) {
    if (!isSourceDown(err)) throw err;
    const next = gate ?? { failures: 0, openUntil: 0 };
    const wasOpen = next.openUntil > 0;
    next.failures += 1;
    if (next.failures >= THRESHOLD) {
      next.openUntil = Date.now() + OPEN_MS;
      if (!wasOpen) {
        console.log(
          `[source-outage] ${key} refused ${next.failures} times in a row, skipping it for ${OPEN_MS / 60_000} minutes`,
        );
      }
    }
    gates.set(key, next);
    return null;
  }
}

/** Drop every gate. For tests and for a deliberate retry from a script. */
export function resetSourceOutages(): void {
  gates.clear();
}
