import type { AnalyticsSink } from "./types";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * GA4. `gtag` only exists once the reader has accepted cookies
 * (`components/script`), so `ready` doubles as the consent check: without
 * consent the event is never sent here, and is dropped once the queue gives up.
 */
export const googleAnalyticsSink: AnalyticsSink = {
  name: "google-analytics",
  ready: () => typeof window.gtag === "function",
  send: (event, props) => window.gtag?.("event", event, props),
};
