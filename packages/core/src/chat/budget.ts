import {
  CHAT_MODEL_SPECS,
  CHAT_WEB_FETCH_MAX_CONTENT_TOKENS,
  CHAT_WEB_FETCH_MAX_USES,
  CHAT_WEB_SEARCH_LIST_USD,
  CHAT_WEB_SEARCH_MAX_USES,
  CHAT_WEB_SEARCH_RESULT_TOKENS_UPPER,
  type ChatModel,
  USD_MICROS,
} from "@unicum.gg/shared";

/**
 * The arithmetic that keeps a supporter's answer inside their credit.
 *
 * An answer is several model calls (one per tool step), and only the first
 * one's size is known before it starts. So each step is admitted on its own
 * worst case, computed at list price (the provider never bills above it) from
 * an upper bound of its input, and the answer stops the moment the credit left
 * cannot cover the next step. Spending can therefore never pass the balance,
 * whatever the model decides to do.
 */

/** Characters per token assumed when estimating a prompt's size. Real text
 * runs at about four; three overestimates the tokens, which is the safe side. */
export const CHARS_PER_TOKEN_UPPER = 3;

/**
 * Most output tokens one step may produce. A comparison of two players with
 * its tables runs past 2,000 on its own, and at 2,000 three answers in the
 * first days were cut mid-sentence on the final step.
 */
export const CHAT_MAX_OUTPUT_TOKENS = 4_000;

/** Most steps (model calls) one answer may take. */
export const CHAT_MAX_STEPS = 6;

/**
 * A step's worst-case cost, micro-dollars. On a model with the web, a single
 * call may also run every search and page fetch it is allowed, each search
 * billed its fee and each result read as input, so all of it is reserved.
 */
export function stepWorstCaseMicros(model: ChatModel, inputTokensUpper: number): number {
  const spec = CHAT_MODEL_SPECS[model];
  const webTokens = spec.web
    ? CHAT_WEB_SEARCH_MAX_USES * CHAT_WEB_SEARCH_RESULT_TOKENS_UPPER +
      CHAT_WEB_FETCH_MAX_USES * CHAT_WEB_FETCH_MAX_CONTENT_TOKENS
    : 0;
  const usd =
    ((inputTokensUpper + webTokens) * spec.listInputPerMillion +
      CHAT_MAX_OUTPUT_TOKENS * spec.listOutputPerMillion) /
      1e6 +
    (spec.web ? CHAT_WEB_SEARCH_MAX_USES * CHAT_WEB_SEARCH_LIST_USD : 0);
  return Math.ceil(usd * USD_MICROS);
}

/** An answer's cost from its token counts at list price: the fallback when
 * the provider's receipt did not arrive, and never below the real bill. */
export function listPriceMicros(
  model: ChatModel,
  usage: { inputTokens?: number; outputTokens?: number },
  webSearches = 0,
): number {
  const spec = CHAT_MODEL_SPECS[model];
  const usd =
    ((usage.inputTokens ?? 0) * spec.listInputPerMillion +
      (usage.outputTokens ?? 0) * spec.listOutputPerMillion) /
      1e6 +
    webSearches * CHAT_WEB_SEARCH_LIST_USD;
  return Math.ceil(usd * USD_MICROS);
}

/**
 * An upper bound for the next step's input, from the step just finished: the
 * whole of its prompt comes back, plus what it wrote, plus the tool results it
 * produced, plus margin.
 */
export function nextStepInputUpper(step: {
  inputTokens?: number;
  outputTokens?: number;
  toolResultChars: number;
}): number {
  return (
    (step.inputTokens ?? 0) +
    (step.outputTokens ?? 0) +
    Math.ceil(step.toolResultChars / CHARS_PER_TOKEN_UPPER) +
    500
  );
}
