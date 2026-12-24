import { attributionProps } from "./attribution";
import {
  ATTRIBUTED_EVENTS,
  type AnalyticsEvent,
  type AnalyticsEventProps,
  type AnalyticsProps,
} from "./events";
import { consoleSink } from "./sinks/console";
import { googleAnalyticsSink } from "./sinks/google-analytics";
import type { AnalyticsSink } from "./sinks/types";
import { umamiSink } from "./sinks/umami";

/**
 * Every tool an event goes to. One call to `track` reaches all of them, so a
 * new tool is a new sink here and nothing at the call sites.
 */
const SINKS: readonly AnalyticsSink[] =
  process.env.NODE_ENV === "development"
    ? [consoleSink]
    : [umamiSink, googleAnalyticsSink];

/** How long an event waits for a tracker that has not loaded, then is dropped. */
const MAX_WAIT_MS = 15_000;
const RETRY_MS = 500;

interface Pending {
  sink: AnalyticsSink;
  event: AnalyticsEvent;
  props: AnalyticsProps;
  at: number;
}

let queue: Pending[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function deliver(sink: AnalyticsSink, event: AnalyticsEvent, props: AnalyticsProps): void {
  try {
    sink.send(event, props);
  } catch {
    // A tracker throwing must never break the page that reported to it.
  }
}

function flush(): void {
  timer = null;
  const now = Date.now();
  queue = queue.filter((p) => {
    if (p.sink.ready()) {
      deliver(p.sink, p.event, p.props);
      return false;
    }
    return now - p.at < MAX_WAIT_MS;
  });
  if (queue.length > 0) timer = setTimeout(flush, RETRY_MS);
}

/** Props with the undefined values dropped, which no tracker stores usefully. */
function compact(props: object): AnalyticsProps {
  const out: AnalyticsProps = {};
  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined && value !== null) out[key] = value as string | number | boolean;
  }
  return out;
}

/**
 * Reports one event to every analytics tool. Safe anywhere: a no-op on the
 * server, never throws, and an event raised before a tracker has loaded waits
 * for it (up to `MAX_WAIT_MS`) rather than being lost.
 */
export function track<E extends AnalyticsEvent>(event: E, props: AnalyticsEventProps[E]): void {
  if (typeof window === "undefined") return;
  const payload = compact({
    ...props,
    ...(ATTRIBUTED_EVENTS.has(event) ? attributionProps() : {}),
  });
  const now = Date.now();
  for (const sink of SINKS) {
    if (sink.ready()) deliver(sink, event, payload);
    else queue.push({ sink, event, props: payload, at: now });
  }
  if (queue.length > 0 && timer === null) timer = setTimeout(flush, RETRY_MS);
}
