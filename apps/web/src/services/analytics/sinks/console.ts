import type { AnalyticsSink } from "./types";

/** Development only: neither tracker loads outside production, so this is how an event is seen. */
export const consoleSink: AnalyticsSink = {
  name: "console",
  ready: () => true,
  send: (event, props) => console.debug("[analytics]", event, props),
};
