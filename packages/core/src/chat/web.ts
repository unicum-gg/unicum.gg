import { anthropic } from "@ai-sdk/anthropic";
import type { ToolSet } from "ai";
import {
  CHAT_WEB_FETCH_MAX_CONTENT_TOKENS,
  CHAT_WEB_FETCH_MAX_USES,
  CHAT_WEB_FETCH_TOOL,
  CHAT_WEB_SEARCH_MAX_USES,
  CHAT_WEB_SEARCH_TOOL,
} from "@unicum.gg/shared";

/**
 * Claude's provider-run web tools, capped per call (the caps are what the
 * worst case of a step is computed from, see `stepWorstCaseMicros`). The basic
 * versions, which the provider documents as eligible for zero data retention.
 * No domain is blocked: the model may read any site, and the prompt's `<WEB>`
 * section is what keeps other statistics sites out of the answer.
 */
export function chatWebTools(): ToolSet {
  return {
    [CHAT_WEB_SEARCH_TOOL]: anthropic.tools.webSearch_20250305({
      maxUses: CHAT_WEB_SEARCH_MAX_USES,
    }),
    [CHAT_WEB_FETCH_TOOL]: anthropic.tools.webFetch_20250910({
      maxUses: CHAT_WEB_FETCH_MAX_USES,
      maxContentTokens: CHAT_WEB_FETCH_MAX_CONTENT_TOKENS,
    }),
  };
}
