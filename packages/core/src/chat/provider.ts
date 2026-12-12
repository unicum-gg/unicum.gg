import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createHash } from "node:crypto";
import {
  CHAT_MODEL_SPECS,
  ChatModel,
  ChatTier,
  USD_MICROS,
  env,
} from "@unicum.gg/shared";

/**
 * CheaperInference, the gateway every chat request goes through: an
 * OpenAI-compatible endpoint that sells models below their list price and
 * never above it, billed from a prepaid wallet.
 *
 * Each tier has its own key, because a key is where the provider enforces its
 * limits (allowed models, monthly budget), and those limits are the last line
 * of the "never lose money" guarantee: whatever our code does, the free key
 * can only reach zero-priced models and the supporters' key cannot spend past
 * its budget.
 */
const BASE_URL = "https://api.cheaperinference.com/v1";

export function chatKey(tier: ChatTier): string | undefined {
  return tier === ChatTier.Free
    ? env.CHEAPER_INFERENCE_API_KEY_FREE
    : env.CHEAPER_INFERENCE_API_KEY_SUPPORTERS;
}

/** What one request actually cost, as the provider settled it, summed over
 * every call the request made (one per tool step). */
export class BillingMeter {
  /** Settled cost, micro-dollars, from the provider's receipts. */
  billedMicros = 0;
  /** Calls whose receipt never arrived (a cut stream). Their cost is then
   * estimated from the token counts at list price, see `settleMicros`. */
  missingReceipts = 0;
  calls = 0;
  /** The model that served the last call. */
  lastModel: string | null = null;

  add(receipt: { billed_cost_usd?: string } | undefined, model: string | null) {
    this.calls += 1;
    if (model) this.lastModel = model;
    const usd = Number(receipt?.billed_cost_usd);
    if (Number.isFinite(usd)) this.billedMicros += Math.ceil(usd * USD_MICROS);
    else this.missingReceipts += 1;
  }
}

type Receipt = {
  object?: string;
  cheaper_inference?: { billing?: { billed_cost_usd?: string }; requested_model?: string };
  /** Anthropic's format: the settled cost rides the closing `message_delta`,
   * and the model the opening `message_start`. */
  type?: string;
  billing?: { billed_cost_usd?: string };
  message?: { model?: string };
};

/**
 * Passes a streamed completion through unchanged, minus the provider's own
 * events, the final receipt being read into the meter. None of them is an
 * OpenAI chunk (no `choices`), and the AI SDK's parser fails the whole answer
 * on one it does not know: an opening `cheaper_inference.request` event, which
 * only shows on some calls, cut answers off right after their first tool call
 * until every `cheaper_inference.*` object was dropped rather than the receipt
 * alone.
 */
function meterStream(body: ReadableStream<Uint8Array>, meter: BillingMeter): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let receiptSeen = false;
  let model: string | null = null;
  const handle = (event: string, controller: TransformStreamDefaultController<Uint8Array>) => {
    const data = event
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("");
    // Anthropic's format carries the receipt inside an event the SDK reads,
    // so it is metered and passed through.
    if (data.startsWith("{\"type\":\"message_")) {
      try {
        const parsed = JSON.parse(data) as Receipt;
        if (parsed.type === "message_start") model = parsed.message?.model ?? model;
        if (parsed.type === "message_delta" && parsed.billing) {
          receiptSeen = true;
          meter.add(parsed.billing, model);
        }
      } catch {
        // Not JSON we can read: the receipt then counts as missing.
      }
    }
    if (data && data !== "[DONE]" && data.includes("cheaper_inference")) {
      try {
        const parsed = JSON.parse(data) as Receipt;
        if (parsed.object?.startsWith("cheaper_inference.")) {
          if (parsed.object === "cheaper_inference.receipt") {
            receiptSeen = true;
            meter.add(
              parsed.cheaper_inference?.billing,
              parsed.cheaper_inference?.requested_model ?? null,
            );
          }
          return;
        }
      } catch {
        // Not JSON we can read: pass it through like any other event.
      }
    }
    controller.enqueue(encoder.encode(`${event}\n\n`));
  };
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        let cut = buffer.indexOf("\n\n");
        while (cut !== -1) {
          handle(buffer.slice(0, cut), controller);
          buffer = buffer.slice(cut + 2);
          cut = buffer.indexOf("\n\n");
        }
      },
      flush(controller) {
        if (buffer.trim()) handle(buffer, controller);
        if (!receiptSeen) meter.add(undefined, null);
      },
    }),
  );
}

function safetyIdOf(userId: string): string {
  return createHash("sha256").update(`unicum-chat:${userId}`).digest("hex").slice(0, 32);
}

/** Meter a response, streamed or not, whichever format it is in. */
function metered(res: Response, meter: BillingMeter): Response | Promise<Response> {
  if (!res.ok || !res.body) return res;
  if (res.headers.get("content-type")?.includes("text/event-stream")) {
    return new Response(meterStream(res.body, meter), {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  }
  return res
    .clone()
    .json()
    .catch(() => null)
    .then((json: { usage?: { cost?: number }; billing?: { billed_cost_usd?: string }; model?: string } | null) => {
      meter.add(
        json?.billing ?? (json?.usage?.cost != null ? { billed_cost_usd: String(json.usage.cost) } : undefined),
        json?.model ?? null,
      );
      return res;
    });
}

/**
 * The supporters' Claude models, on the provider's Anthropic-compatible
 * endpoint rather than its OpenAI one: Claude's own web search and page fetch
 * only run there. Same key, same receipts (read from the closing
 * `message_delta`), `zdr` on every request and the hashed user id as
 * Anthropic's `metadata.user_id`.
 */
export function chatAnthropicProvider(opts: { userId: string; meter: BillingMeter }) {
  const apiKey = chatKey(ChatTier.Supporter);
  if (!apiKey) throw new Error("No CheaperInference key for the supporter tier");
  const safetyId = safetyIdOf(opts.userId);
  return createAnthropic({
    baseURL: BASE_URL,
    apiKey,
    headers: { "x-ci-stream-receipt": "1" },
    fetch: async (input, init) => {
      let nextInit = init;
      if (init?.body && typeof init.body === "string") {
        const body = JSON.parse(init.body) as Record<string, unknown>;
        body.zdr = true;
        body.metadata = { ...(body.metadata as object | undefined), user_id: safetyId };
        // Thinking off on every call, whatever the SDK passed: it counts
        // against the output cap, and an answer that spent it all thinking
        // ended with its data read and not one word written.
        body.thinking = { type: "disabled" };
        nextInit = { ...init, body: JSON.stringify(body) };
      }
      return metered(await fetch(input, nextInit), opts.meter);
    },
  });
}

/**
 * A provider bound to one tier, one model's request options and one meter.
 *
 * Everything CheaperInference-specific is added to the request body here, so
 * the call site stays plain AI SDK: `zdr` where the model is served without
 * retention, a hashed per-user `safety_identifier` (so a provider that blocks
 * an abusive user blocks that user and not our whole key), and, on the free
 * models, a bounded reasoning effort, since one once spent five thousand
 * tokens thinking and answered nothing.
 */
export function chatProvider(opts: {
  tier: ChatTier;
  userId: string;
  meter: BillingMeter;
}) {
  const apiKey = chatKey(opts.tier);
  if (!apiKey) throw new Error(`No CheaperInference key for the ${opts.tier} tier`);
  const safetyId = safetyIdOf(opts.userId);

  return createOpenAI({
    baseURL: BASE_URL,
    apiKey,
    headers: { "x-ci-stream-receipt": "1" },
    fetch: async (input, init) => {
      let nextInit = init;
      if (init?.body && typeof init.body === "string") {
        const body = JSON.parse(init.body) as Record<string, unknown>;
        const spec = CHAT_MODEL_SPECS[body.model as ChatModel];
        if (spec?.zdr) body.zdr = true;
        body.safety_identifier = safetyId;
        // The free models reason by default, and this bounds it. On Claude the
        // same field TURNS thinking on, which would only add cost, so a paid
        // model is sent without it.
        if (spec && spec.listInputPerMillion === 0) body.reasoning_effort ??= "low";
        if (body.stream) body.stream_options = { include_usage: true };
        nextInit = { ...init, body: JSON.stringify(body) };
      }
      return metered(await fetch(input, nextInit), opts.meter);
    },
  });
}
