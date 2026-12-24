import type { AnalyticsEvent, AnalyticsProps } from "../events";

/**
 * One analytics tool. Adding a tool is writing one of these and listing it in
 * `SINKS` (`services/analytics`): no call site changes.
 */
export interface AnalyticsSink {
  name: string;
  /**
   * Whether the tool can take an event right now. A tracker loads after the
   * page (Umami is deferred, GA4 waits for consent), so an event raised early,
   * such as a purchase read on arrival, is held until this turns true.
   */
  ready(): boolean;
  send(event: AnalyticsEvent, props: AnalyticsProps): void;
}
