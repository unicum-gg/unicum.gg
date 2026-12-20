import { APICallError, wrapLanguageModel, type LanguageModel } from "ai";
import {
  CHAT_FREE_MODELS,
  CHAT_SUPPORTER_MODELS,
  ChatModel,
  ChatModelChoice,
  ChatTier,
} from "@unicum.gg/shared";
import { chatAnthropicProvider, chatKey, chatProvider, type BillingMeter } from "./provider";

/**
 * Which free models are free right now.
 *
 * "Free" on CheaperInference means a supplier sells the model at zero today,
 * and the provider says itself the set changes daily. So the free tier never
 * trusts its own list: before a model serves a free request it must be in the
 * provider's live `free=true` set, and one that billed anything is benched for
 * an hour whatever the list says (see `benchFreeModel`). With nothing left, the
 * free tier pauses; it never falls through to a paid model.
 */
const FREE_LIST_TTL_MS = 10 * 60 * 1000;
const BENCH_MS = 60 * 60 * 1000;

declare global {
  var __chatFreeModels: { ids: Set<string>; at: number } | undefined;
  var __chatBenched: Map<string, number> | undefined;
}

async function liveFreeModels(): Promise<Set<string>> {
  const cached = globalThis.__chatFreeModels;
  if (cached && Date.now() - cached.at < FREE_LIST_TTL_MS) return cached.ids;
  const key = chatKey(ChatTier.Free);
  if (!key) return new Set();
  try {
    const res = await fetch("https://api.cheaperinference.com/v1/models?free=true", {
      headers: { authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { data?: { id: string; is_free?: boolean }[] };
    const ids = new Set((json.data ?? []).filter((m) => m.is_free).map((m) => m.id));
    globalThis.__chatFreeModels = { ids, at: Date.now() };
    return ids;
  } catch (err) {
    console.warn("[chat] free model list unavailable:", err);
    // A stale list is better than none for a few minutes, and the receipt
    // check still catches a model that started charging.
    return cached?.ids ?? new Set();
  }
}

/** Take a free model out of rotation after it billed something. */
export function benchFreeModel(model: string): void {
  globalThis.__chatBenched ??= new Map();
  globalThis.__chatBenched.set(model, Date.now() + BENCH_MS);
  console.error(`[chat] free model ${model} billed a request: benched for an hour`);
}

function isBenched(model: string): boolean {
  const until = globalThis.__chatBenched?.get(model);
  return until !== undefined && until > Date.now();
}

/** The free models usable now, in preference order. */
export async function availableFreeModels(): Promise<ChatModel[]> {
  const live = await liveFreeModels();
  return CHAT_FREE_MODELS.filter((id) => live.has(id) && !isBenched(id));
}

/**
 * A model that tries the next one when a call cannot even start (an outage, a
 * rate limit, a model withdrawn overnight). A call that started and then failed
 * is not retried, since its partial answer has already been streamed.
 *
 * A failure the provider calls transient is first retried on the same model
 * (`RETRY_DELAYS_MS`), and only then handed on. The provider answers glyph
 * with a 503 "No route ... completed this request. Retry the request." now
 * and then (2 calls in 6 sent together, measured 2026-12-18), and every one
 * of those fell straight through to nemotron, whose answers were the worst of
 * the day: figures it invented, no suggestions block, a reader addressed in
 * the third person. The SDK's own retries never reached the first model,
 * since this middleware catches the error before they see it.
 */
type ChatLanguageModel = ReturnType<ReturnType<typeof chatProvider>["chat"]>;

const RETRY_DELAYS_MS = [500, 1_500];

async function retryTransient<T>(modelId: string, call: () => PromiseLike<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await call();
    } catch (err) {
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !APICallError.isInstance(err) || !err.isRetryable) throw err;
      console.warn(`[chat] ${modelId} answered ${err.statusCode ?? "no status"}, retrying in ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function withFallback(models: ChatLanguageModel[]): ChatLanguageModel {
  const [first, ...rest] = models;
  if (!first) throw new Error("withFallback needs at least one model");
  if (rest.length === 0) return first;
  const next = withFallback(rest);
  return wrapLanguageModel({
    model: first,
    middleware: {
      specificationVersion: "v4",
      wrapStream: async ({ doStream, params }) => {
        try {
          return await retryTransient(first.modelId, doStream);
        } catch (err) {
          console.warn(`[chat] ${first.modelId} failed, falling back to ${next.modelId}:`, err);
          return next.doStream(params);
        }
      },
      wrapGenerate: async ({ doGenerate, params }) => {
        try {
          return await retryTransient(first.modelId, doGenerate);
        } catch (err) {
          console.warn(`[chat] ${first.modelId} failed, falling back to ${next.modelId}:`, err);
          return next.doGenerate(params);
        }
      },
    },
  }) as ChatLanguageModel;
}

export type ResolvedChatModel = {
  model: LanguageModel;
  /** The ids in the order they will be tried (one for a supporter). */
  ids: ChatModel[];
};

/**
 * The model a request runs on, or null when its tier cannot be served right
 * now (no key configured, or no free model is free today).
 */
export async function resolveChatModel(opts: {
  tier: ChatTier;
  choice: ChatModelChoice;
  userId: string;
  meter: BillingMeter;
}): Promise<ResolvedChatModel | null> {
  if (!chatKey(opts.tier)) return null;
  if (opts.tier === ChatTier.Supporter) {
    // Claude, on the Anthropic-compatible endpoint where its web tools run.
    const id = CHAT_SUPPORTER_MODELS[opts.choice];
    const anthropic = chatAnthropicProvider({ userId: opts.userId, meter: opts.meter });
    return { model: anthropic(id), ids: [id] };
  }
  const provider = chatProvider({ tier: opts.tier, userId: opts.userId, meter: opts.meter });
  const ids = await availableFreeModels();
  if (ids.length === 0) return null;
  return { model: withFallback(ids.map((id) => provider.chat(id))), ids };
}
