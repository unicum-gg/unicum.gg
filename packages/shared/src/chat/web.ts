/**
 * The assistant's access to the web, on the paid models only.
 *
 * A web search is billed per search on top of the tokens (its results are read
 * as input), so it can only be offered where usage is paid for: the free tier
 * reads the whole site and the API, and nothing beyond. Every figure here
 * feeds the worst case a step is admitted on, so the caps are hard limits the
 * provider enforces per call, not hints.
 */

/** Tool names, as the model calls them and as the page draws them. */
export const CHAT_WEB_SEARCH_TOOL = "web_search";
export const CHAT_WEB_FETCH_TOOL = "web_fetch";
export const CHAT_WEB_TOOLS: readonly string[] = [CHAT_WEB_SEARCH_TOOL, CHAT_WEB_FETCH_TOOL];

/** Most searches and page reads one model call may make. */
export const CHAT_WEB_SEARCH_MAX_USES = 3;
export const CHAT_WEB_FETCH_MAX_USES = 2;

/** Most tokens one fetched page may add to the input. */
export const CHAT_WEB_FETCH_MAX_CONTENT_TOKENS = 8_000;

/** A search's fee at list price, USD (the provider discounts it, never more). */
export const CHAT_WEB_SEARCH_LIST_USD = 0.01;

/** Upper bound of the tokens one search's results add to the input. Measured
 * at about 21,000 for ten results; the margin is the safe side. */
export const CHAT_WEB_SEARCH_RESULT_TOKENS_UPPER = 30_000;
