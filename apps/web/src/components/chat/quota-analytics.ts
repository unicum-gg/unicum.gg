import { track } from "@/services/analytics";
import { AnalyticsEvent, type ChatQuota } from "@/services/analytics/events";

/** The limits already reported on this page, so a refusal and the lock it leads to count once. */
const reported = new Set<ChatQuota>();

/**
 * Reports that the reader met a chat limit, once per limit per page load. Two
 * places see the same moment (the server refusing a question, then the usage
 * bar locking the free model), and a reader opening the chat already locked
 * sees only the second.
 */
export function reportChatQuota(quota: ChatQuota): void {
  if (reported.has(quota)) return;
  reported.add(quota);
  track(AnalyticsEvent.ChatQuotaReached, { quota });
}
