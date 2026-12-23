/** The tool an answer calls to put a question back to the reader. It ends the
 * answer: the page draws the question with its options, and the reader's pick
 * comes back as their next message, like anything they type. */
export const CHAT_ASK_TOOL = "ask_reader";

/** How many options a question may offer. */
export const CHAT_ASK_MIN_OPTIONS = 2;
export const CHAT_ASK_MAX_OPTIONS = 6;

/** A question an answer put to the reader. */
export type ChatQuestion = {
  question: string;
  options: string[];
  /** Whether the reader may pick several options. */
  multiple: boolean;
};

/** Read a question out of a tool call's input, which the model wrote, so
 * nothing about its shape is taken on trust. */
export function parseChatQuestion(input: unknown): ChatQuestion | null {
  if (!input || typeof input !== "object") return null;
  const { question, options, multiple } = input as Record<string, unknown>;
  if (typeof question !== "string" || !question.trim() || !Array.isArray(options)) return null;
  const picks = [
    ...new Set(options.filter((o): o is string => typeof o === "string").map((o) => o.trim())),
  ]
    .filter(Boolean)
    .slice(0, CHAT_ASK_MAX_OPTIONS);
  if (picks.length < CHAT_ASK_MIN_OPTIONS) return null;
  return { question: question.trim(), options: picks, multiple: multiple === true };
}

/** The reader's reply to a question, as the message sent on their behalf. */
export function chatQuestionReply(picks: readonly string[]): string {
  return picks.join(", ");
}
