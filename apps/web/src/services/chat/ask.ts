import { jsonSchema, tool, type ToolSet } from "ai";
import { CHAT_ASK_MAX_OPTIONS, CHAT_ASK_MIN_OPTIONS, CHAT_ASK_TOOL } from "@unicum.gg/shared";

/**
 * The one tool that reads nothing: it puts a question back to the reader, and
 * the answer stops there (`hasToolCall` in `streamAnswer`). The page draws the
 * question with its options, and the pick comes back as the reader's next
 * message, so nothing the browser sends is ever stored as a tool result.
 *
 * Written for the requests a guess answers badly: which tank to buy, a plan
 * for the evening. An answer to those depends on what the reader wants. A
 * stream title was one of them until the logs showed what asking cost: of two
 * readers asked, one left without replying and the other answered twice
 * before seeing a single title, so a title is now written outright, three
 * tones to pick from. When to ask lives in the description alone, so the
 * prompt carries no rule of its own about it.
 */
export function askTools(): ToolSet {
  return {
    [CHAT_ASK_TOOL]: tool({
      description: `Ask the reader one question back, with ${CHAT_ASK_MIN_OPTIONS} to ${CHAT_ASK_MAX_OPTIONS} short options to pick from, instead of guessing. Use it only when the best answer depends on the reader's own taste, goal or situation and the request does not say it (which tank to buy: budget, play style, tier; advice: what they want to improve). Never for a stream or video title: write three titles of different tones straight away instead. Never for anything the other tools can find, never twice in a row, and never once the reader has already answered such a question in this conversation. Call it alone, write no text with it: the answer ends on the question and the reader replies with their pick, or types something else.`,
      inputSchema: jsonSchema<{ question: string; options: string[]; multiple?: boolean }>({
        type: "object",
        properties: {
          question: {
            type: "string",
            description: "The question, short, in the language of the reader's last message.",
          },
          options: {
            type: "array",
            items: { type: "string" },
            minItems: CHAT_ASK_MIN_OPTIONS,
            maxItems: CHAT_ASK_MAX_OPTIONS,
            description: "The answers to pick from, in the same language. Each one line, up to a short sentence: a full proposal (a whole stream title, a tank with why) reads better than a bare keyword.",
          },
          multiple: {
            type: "boolean",
            description: "Whether the reader may pick several options. Default false.",
          },
        },
        required: ["question", "options"],
      }),
      execute: async () => "Asked. The reader's reply comes as their next message.",
    }),
  };
}
