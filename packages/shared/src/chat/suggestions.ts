/**
 * Follow-up questions the assistant appends to an answer, in a tagged block
 * the page lifts out and offers above the input. Asked of the model in the
 * same answer rather than in a second call: it already has the context, and
 * the block costs a few dozen tokens.
 */
export const CHAT_SUGGESTIONS_TAG = "suggestions";

/** How many the page shows, at most. */
export const CHAT_SUGGESTIONS_MAX = 6;

/**
 * The marker a model without the web ends an answer with when the question
 * needed it: the page draws an offer to ask a model that can search instead,
 * so the model never has to write a sales line itself.
 */
export const CHAT_NEEDS_WEB_MARKER = "<needs-web/>";

const OPEN = `<${CHAT_SUGGESTIONS_TAG}>`;
const CLOSE = `</${CHAT_SUGGESTIONS_TAG}>`;

/**
 * An answer's text and its suggestions. The block is cut from the opening tag
 * on, closed or not, so a streaming answer never shows half a block.
 */
export function splitChatSuggestions(text: string): {
  body: string;
  suggestions: string[];
  /** The answer asked for the web it did not have. */
  needsWeb: boolean;
} {
  const needsWeb = text.includes(CHAT_NEEDS_WEB_MARKER);
  if (needsWeb) text = text.replaceAll(CHAT_NEEDS_WEB_MARKER, "");
  const start = text.indexOf(OPEN);
  if (start === -1) return { body: text.trimEnd(), suggestions: [], needsWeb };
  const end = text.indexOf(CLOSE, start);
  const block = text.slice(start + OPEN.length, end === -1 ? undefined : end);
  const suggestions =
    end === -1
      ? []
      : block
          .split("\n")
          .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
          .filter((line) => line.length > 0 && line.length <= 200)
          .slice(0, CHAT_SUGGESTIONS_MAX);
  return { body: text.slice(0, start).trimEnd(), suggestions, needsWeb };
}

/**
 * The text of an answer worth showing: what the model wrote after its last
 * tool call. Anything before it is narration of the lookup ("Pulling your
 * stats…"), which models write despite being told not to, and which the
 * source receipts already say better.
 */
export function chatAnswerText(parts: readonly { type: string; text?: string }[]): string {
  let lastTool = -1;
  parts.forEach((part, i) => {
    if (part.type.startsWith("tool-") || part.type === "dynamic-tool") lastTool = i;
  });
  // Text parts within one step are pieces of one text (Claude cuts a sentence
  // at every citation), so they are joined as they are; a new step starts a
  // new paragraph.
  let out = "";
  for (const part of parts.slice(lastTool + 1)) {
    if (part.type === "step-start" && out) out += "\n\n";
    else if (part.type === "text" && part.text) out += part.text;
  }
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

/** The tag a figure is wrapped in for the page to colour it by its band. */
export const CHAT_RATING_TAG = "rating";

/**
 * An answer's text without the markup only the page reads (rating tags keep
 * their number): what is copied, read aloud and logged.
 */
export function stripChatMarkup(text: string): string {
  return text.replace(/<rating\b[^>]*>([\s\S]*?)<\/rating>/g, "$1").replace(/<\/?rating\b[^>]*>/g, "");
}
