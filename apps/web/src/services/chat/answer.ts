import {
  convertToModelMessages,
  getToolName,
  hasToolCall,
  isToolUIPart,
  stepCountIs,
  type ModelMessage,
  streamText,
  type StepResult,
  type StopCondition,
  type ToolCallRepairFunction,
  type ToolSet,
  type UIMessage,
} from "ai";
import {
  CHAT_ASK_TOOL,
  CHAT_OFFER_TOOL,
  ChatModel,
  type ChatModelChoice,
  ChatTier,
  CHAT_WEB_SEARCH_TOOL,
  CHAT_WEB_TOOLS,
  chatAnswerText,
  parseChatOffer,
  parseChatQuestion,
  splitChatSuggestions,
  stripChatMarkup,
} from "@unicum.gg/shared";
import {
  CHARS_PER_TOKEN_UPPER,
  CHAT_FREE_MAX_OUTPUT_TOKENS,
  CHAT_MAX_OUTPUT_TOKENS,
  CHAT_MAX_STEPS,
  listPriceMicros,
  nextStepInputUpper,
  stepWorstCaseMicros,
} from "@unicum.gg/core/chat/budget";
import { appendMessages, type StoredChatMessage } from "@unicum.gg/core/chat/conversations";
import { debitChatCredit } from "@unicum.gg/core/chat/credits";
import { ChatOutcome, recordChatOutcome } from "@unicum.gg/core/chat/health";
import { benchFreeModel, type ResolvedChatModel } from "@unicum.gg/core/chat/models";
import { postChatExchange } from "@unicum.gg/core/chat/discord-log";
import type { BillingMeter } from "@unicum.gg/core/chat/provider";
import { recordChatUsage, releaseChatLock } from "@unicum.gg/core/chat/usage";
import { withKeepAlive } from "./keep-alive";
import { ChatToolError } from "./tools";

/** Added to the system prompt on an answer's last step, which runs without
 * tools: the model is told why, so it writes with what it has rather than
 * apologising for a call it cannot make. */
const FINAL_STEP_NOTE = `<LAST_STEP>
No more tool calls are possible for this answer. Write the final answer now from the tool results above. If they do not settle the question, give what they do show and say plainly what is missing, in one sentence.
</LAST_STEP>`;

/** What the chat's answers carry beside their text, for the page to show. */
export type ChatMessageMetadata = { tier?: ChatTier; model?: string; feedback?: string };
export type ChatUIMessage = UIMessage<ChatMessageMetadata>;

/** The longest history sent back to the model, in characters. Older messages
 * fall off the front; the conversation itself keeps them. */
const MAX_HISTORY_CHARS = 60_000;

function charsOf(message: StoredChatMessage | ChatUIMessage): number {
  return JSON.stringify(message.parts).length;
}

/** The most recent messages that fit, always starting on a user message so a
 * dangling tool result never opens the prompt. */
export function trimHistory<M extends StoredChatMessage | ChatUIMessage>(messages: M[]): M[] {
  let total = 0;
  let start = messages.length;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    total += charsOf(messages[i]);
    if (total > MAX_HISTORY_CHARS && start < messages.length) break;
    start = i;
  }
  while (start < messages.length && messages[start].role !== "user") start += 1;
  return messages.slice(start);
}

/** Characters the named tools' schemas add to a step's input. */
export function schemaChars(tools: ToolSet, names: Iterable<string>): number {
  let chars = 0;
  for (const name of names) {
    const t = tools[name];
    if (t) chars += JSON.stringify({ d: t.description, s: t.inputSchema }).length;
  }
  return chars;
}

/** Upper bound of the first step's input, tokens: only the tools active at
 * the start are sent, so only theirs count. */
export function firstStepInputUpper(
  system: string,
  tools: ToolSet,
  active: string[],
  history: ChatUIMessage[],
): number {
  const chars = system.length + schemaChars(tools, active) + history.reduce((n, m) => n + charsOf(m), 0);
  return Math.ceil(chars / CHARS_PER_TOKEN_UPPER) + 500;
}

export type AnswerOptions = {
  userId: string;
  conversationId: string;
  tier: ChatTier;
  resolved: ResolvedChatModel;
  meter: BillingMeter;
  system: string;
  tools: ToolSet;
  /** The tools callable at this point of the answer, which grow as
   * `load_tools` switches more on (see `chatTools`). */
  activeTools: () => string[];
  /** Turns a call to a tool not loaded yet into its load (`toolLoader`). */
  repairToolCall: ToolCallRepairFunction<ToolSet>;
  /** History plus the new question, as the page will show them. */
  messages: ChatUIMessage[];
  /** The same, converted for the model. */
  modelMessages: ModelMessage[];
  /** The question itself, saved with the answer. */
  question: ChatUIMessage;
  /** Spendable credit when the answer started (supporters), micro-dollars. */
  creditMicros: number;
  /** Who asked and with what, for the private exchange log. */
  log: { nickname: string; region: string; choice: ChatModelChoice | null; question: string };
};

/** What an answer cost, once settled. */
type Settlement = { model: string; inputTokens: number; outputTokens: number; costMicros: number };

/** How long the exchange log waits for the accounting before posting without
 * it: the post must never hang on a settlement that failed. */
const SETTLEMENT_WAIT_MS = 30_000;

/**
 * Stream one answer and account for it.
 *
 * The accounting runs once, whichever way the answer ends (finished, failed,
 * aborted by the reader closing the tab): the provider has billed what it
 * billed by then, so it is recorded and debited, and the account's lock is
 * released. The question and the answer are saved by the UI stream's own
 * `onFinish`, which is the one that holds the finished message.
 */
export function streamAnswer(opts: AnswerOptions): Response {
  const model = opts.resolved.ids[0];
  let settled = false;
  let resolveSettlement: (s: Settlement | null) => void = () => undefined;
  const settlement = new Promise<Settlement | null>((resolve) => {
    resolveSettlement = resolve;
  });

  const settle = async (
    usage: { inputTokens?: number; outputTokens?: number; cachedTokens?: number },
    webSearches = 0,
  ) => {
    if (settled) return;
    settled = true;
    try {
      const servedBy = (opts.meter.lastModel ?? model) as ChatModel;
      // A missing receipt is priced from the tokens at list price, which the
      // provider never bills above, so the meter can only over-count.
      const costMicros =
        opts.meter.missingReceipts > 0
          ? Math.max(opts.meter.billedMicros, listPriceMicros(servedBy, usage, webSearches))
          : opts.meter.billedMicros;
      if (opts.tier === ChatTier.Free && opts.meter.billedMicros > 0) {
        benchFreeModel(servedBy);
      }
      await recordChatUsage({
        userId: opts.userId,
        tier: opts.tier,
        model: servedBy,
        inputTokens: usage.inputTokens ?? 0,
        cachedTokens: usage.cachedTokens ?? 0,
        outputTokens: usage.outputTokens ?? 0,
        costMicros,
      });
      if (opts.tier === ChatTier.Supporter) await debitChatCredit(opts.userId, costMicros);
      resolveSettlement({
        model: servedBy,
        inputTokens: usage.inputTokens ?? 0,
        outputTokens: usage.outputTokens ?? 0,
        costMicros,
      });
    } catch (err) {
      console.error("[chat] accounting failed:", err);
      resolveSettlement(null);
    } finally {
      await releaseChatLock(opts.userId).catch(() => null);
    }
  };

  // The active tools each step was sent with, so the next step's worst case
  // can count the schemas a `load_tools` call has just added.
  const activeAtStep: string[][] = [];

  // Whether the credit left covers `count` more steps after `steps`, each at
  // the next step's worst case (an upper bound for the later ones too, since
  // a step's input only grows by what the step before added). The free tier
  // is bounded by its quota instead, and by the step cap.
  const creditCovers = (steps: readonly StepResult<ToolSet>[], count: number): boolean => {
    if (opts.tier !== ChatTier.Supporter) return true;
    const last = steps.at(-1);
    if (!last) return true;
    const spent = steps.reduce((n, s) => n + listPriceMicros(model, s.usage, webSearchesOf([s])), 0);
    // Tools the last step loaded are sent from the next one on, schemas and
    // all, and the last step's own input did not carry them yet.
    const loadedSchemaChars = schemaChars(
      opts.tools,
      opts.activeTools().filter((name) => !activeAtStep.at(-1)?.includes(name)),
    );
    const toolResultChars = JSON.stringify(last.toolResults ?? []).length + loadedSchemaChars;
    const next = stepWorstCaseMicros(
      model,
      nextStepInputUpper({ ...last.usage, toolResultChars }),
    );
    return spent + next * count <= opts.creditMicros;
  };
  const withinCredit: StopCondition<ToolSet> = ({ steps }) => !creditCovers(steps, 1);

  // The step that will be the answer's last (the cap, or the credit running
  // out after it) may not call a tool, or it ends on a call nobody reads and
  // the reader gets nothing: a free model hunting a player through a
  // leaderboard spent all six steps on calls and wrote no text at all.
  const isFinalStep = (stepNumber: number, steps: readonly StepResult<ToolSet>[]): boolean =>
    stepNumber >= CHAT_MAX_STEPS - 1 || !creditCovers(steps, 2);

  const result = streamText({
    model: opts.resolved.model,
    system: opts.system,
    messages: opts.modelMessages,
    tools: opts.tools,
    // The core set, never the whole catalogue (`prepareStep` widens it).
    activeTools: opts.activeTools(),
    repairToolCall: opts.repairToolCall,
    maxOutputTokens: opts.tier === ChatTier.Free ? CHAT_FREE_MAX_OUTPUT_TOKENS : CHAT_MAX_OUTPUT_TOKENS,
    // Claude thinks by default on this route, and its thinking counts against
    // the output cap: answers were cut off mid-word once a long one had spent
    // the budget thinking. The answers here are lookups and summaries, so it
    // is switched off, which also halves what an answer costs.
    providerOptions: { anthropic: { thinking: { type: "disabled" } } },
    // A question put back to the reader ends the answer: their reply is the
    // next message, so a further step would only answer in their place.
    stopWhen: [stepCountIs(CHAT_MAX_STEPS), withinCredit, hasToolCall(CHAT_ASK_TOOL)],
    // How the tools are taken away differs by route. Claude refuses a history
    // holding tool calls once no tool is declared, and honours `none`; the
    // free models answer `none` with a 400 ("only auto is supported") and are
    // fine with no tools at all.
    // Every step is also sent only its active tools: the core set plus what
    // `load_tools` has switched on, never the whole catalogue.
    prepareStep: ({ stepNumber, steps }) => {
      const active = opts.activeTools();
      // Judged before this step is recorded, so the worst case still sees
      // the tools the last step loaded as new.
      const final = isFinalStep(stepNumber, steps);
      activeAtStep[stepNumber] = active;
      return final
        ? {
            ...(opts.tier === ChatTier.Supporter
              ? { toolChoice: "none" as const, activeTools: active }
              : { activeTools: [] }),
            system: `${opts.system}\n\n${FINAL_STEP_NOTE}`,
          }
        : { activeTools: active };
    },
    onFinish: ({ totalUsage, steps, finishReason }) => {
      // A broken stream is counted once, by `onError` below.
      if (finishReason !== "error") void recordChatOutcome(ChatOutcome.Answered, opts.tier);
      return settle(
        {
          inputTokens: totalUsage.inputTokens,
          outputTokens: totalUsage.outputTokens,
          cachedTokens: totalUsage.inputTokenDetails.cacheReadTokens,
        },
        webSearchesOf(steps),
      );
    },
    onError: ({ error }) => {
      console.error("[chat] answer failed:", error);
      void recordChatOutcome(ChatOutcome.Failed, opts.tier, error);
      void settle({});
    },
    onAbort: ({ steps }) =>
      settle(
        {
          inputTokens: steps.reduce((n, s) => n + (s.usage.inputTokens ?? 0), 0),
          outputTokens: steps.reduce((n, s) => n + (s.usage.outputTokens ?? 0), 0),
        },
        webSearchesOf(steps),
      ),
  });

  // Run to the end even if the reader leaves, so the answer is saved and
  // accounted for rather than lost with the connection.
  void result.consumeStream();

  const response = result.toUIMessageStreamResponse<ChatUIMessage>({
    originalMessages: opts.messages,
    // A second reader of the same stream, independent of the page's. Without
    // it a reader who drops (a closed tab, the proxy timing out an idle
    // connection) cancels the stream `onFinish` reads, which then saves the
    // answer as it stood at that instant: four answers were saved empty that
    // way while the model went on writing them.
    consumeSseStream: ({ stream }) => {
      void stream.pipeTo(new WritableStream()).catch(() => undefined);
    },
    // The pages a web answer cites, drawn as receipts beside the site's own.
    sendSources: true,
    // Without it the answer goes out with an empty id, and every answer after
    // the first was then dropped on save as a duplicate of that one.
    generateMessageId: () => crypto.randomUUID(),
    messageMetadata: ({ part }) =>
      part.type === "finish" ? { tier: opts.tier, model: opts.meter.lastModel ?? model } : undefined,
    onFinish: async ({ responseMessage, isAborted, finishReason }) => {
      if (isAborted && responseMessage.parts.length === 0) return;
      try {
        await appendMessages(opts.conversationId, [
          opts.question as StoredChatMessage,
          responseMessage as StoredChatMessage,
        ]);
      } catch (err) {
        console.error("[chat] saving the conversation failed:", err);
      }
      void logExchange(opts, responseMessage, settlement, isAborted || finishReason === "error");
    },
    // A tool's own failure is ours to show and says why it failed; anything
    // else may carry a provider's internals.
    onError: (error) =>
      error instanceof ChatToolError ? error.message : "The answer could not be completed.",
  });
  return withKeepAlive(response);
}

/** Web searches the steps ran, each billed its own fee. */
function webSearchesOf(steps: readonly { toolCalls: readonly { toolName: string }[] }[]): number {
  return steps.reduce(
    (n, s) => n + s.toolCalls.filter((c) => c.toolName === CHAT_WEB_SEARCH_TOOL).length,
    0,
  );
}

/**
 * Model messages for a history. Web searches an earlier answer ran on a paid
 * model are dropped when the history goes to a model without the web: their
 * results are the provider's own blocks, which another model cannot read, and
 * what they found is already in the answer's text.
 */
export function toModelMessages(messages: ChatUIMessage[], tools: ToolSet) {
  const web = CHAT_WEB_TOOLS.some((name) => name in tools);
  // Earlier answers' reasoning is never sent back: it carries nothing the
  // answer's text does not, costs its tokens again on every question, and a
  // thinking block in the history invites the model to think again.
  const history = messages.map((m) => ({
    ...m,
    parts: m.parts.filter(
      (p) =>
        p.type !== "reasoning" &&
        (web || !(isToolUIPart(p) && CHAT_WEB_TOOLS.includes(getToolName(p)))),
    ),
  }));
  return convertToModelMessages(history, { tools, ignoreIncompleteToolCalls: true });
}

/** An answer as the log shows it: its text, then any question it put back
 * to the reader, which carries no text of its own. */
function loggedAnswer(answer: ChatUIMessage): string {
  const text = stripChatMarkup(splitChatSuggestions(chatAnswerText(answer.parts)).body).trim();
  const asked = answer.parts
    .filter(isToolUIPart)
    .filter((p) => getToolName(p) === CHAT_ASK_TOOL)
    .map((p) => parseChatQuestion(p.input))
    .filter((q) => q !== null)
    .map((q) => `❓ ${q.question}\n${q.options.map((o) => `- ${o}`).join("\n")}`);
  const offered = answer.parts
    .filter(isToolUIPart)
    .filter((p) => getToolName(p) === CHAT_OFFER_TOOL)
    .map((p) => parseChatOffer(p.input))
    .filter((o) => o !== null)
    .map((o) => `🎁 Card offered: ${o.product}${o.mod ? ` (${o.mod})` : ""}`);
  return [text, ...asked, ...offered].filter(Boolean).join("\n\n");
}

/** Post the exchange to the private log once its cost is known. */
async function logExchange(
  opts: AnswerOptions,
  answer: ChatUIMessage,
  settlement: Promise<Settlement | null>,
  incomplete: boolean,
): Promise<void> {
  try {
    const settled = await Promise.race([
      settlement,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), SETTLEMENT_WAIT_MS)),
    ]);
    await postChatExchange({
      conversationId: opts.conversationId,
      answerId: answer.id,
      nickname: opts.log.nickname,
      region: opts.log.region,
      tier: opts.tier,
      choice: opts.log.choice,
      model: settled?.model ?? opts.resolved.ids[0],
      question: opts.log.question,
      answer: loggedAnswer(answer),
      tools: answer.parts.filter(isToolUIPart).map((p) => getToolName(p)),
      inputTokens: settled?.inputTokens ?? 0,
      outputTokens: settled?.outputTokens ?? 0,
      costMicros: settled?.costMicros ?? 0,
      incomplete,
    });
  } catch (err) {
    console.error("[chat] logging the exchange failed:", err);
  }
}
