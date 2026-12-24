import type { AnalyticsSink } from "./types";

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, unknown>) => void };
  }
}

/**
 * Umami, loaded in production for every reader (cookieless). A named event
 * also opens the pageview gate (`components/script/pageview-gate`), which is
 * right: whoever reaches a checkout has turned a page.
 */
export const umamiSink: AnalyticsSink = {
  name: "umami",
  ready: () => typeof window.umami?.track === "function",
  send: (event, props) => window.umami?.track(event, props),
};
