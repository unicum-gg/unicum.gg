import type { ChatTier } from "@unicum.gg/shared";

/**
 * When the chat's silence is worth a line in `#alerts`, decided from values
 * alone so it can be pinned by a test.
 *
 * The chat failed every question from 2026-12-30 22:58 to 2027-01-01 20:08 UTC
 * (a tool schema holding a `$ref` the input builder could not resolve), and
 * nothing said so: eight conversations were opened and never answered, four of
 * them a player's very first question, and the outage was found by someone
 * wondering why the log channel had gone quiet. An answer that fails only ever
 * reached the web's container log, whose rotation keeps about fifteen minutes.
 *
 * Two silences are watched, because a reader gets nothing from either:
 * - answers that fail, judged on CONSECUTIVE failures rather than a rate, since
 *   the chat sees a question every few hours and no window would ever fill;
 * - a tier with no model to answer on (the free tier pauses when every
 *   zero-priced model has left the provider's free list), which is a designed
 *   state rather than a bug, and still one somebody should hear about.
 */

/** What became of one question. Refusals (quota, credit, busy) are none of these. */
export enum ChatOutcome {
  /** The model finished an answer. */
  Answered = "answered",
  /** The request threw, or the answer's stream broke. */
  Failed = "failed",
  /** No model was available to answer on this tier. */
  Unavailable = "unavailable",
}

/**
 * Failed answers in a row before the alert goes out. One is a provider blip
 * and clears itself; two in a row, with nothing answered between, is a chat
 * that is not working. On the outage above it fires at the second question,
 * 43 hours before anybody noticed.
 */
export const CHAT_FAILURE_THRESHOLD = 2;

export enum ChatHealthAction {
  Announce = "announce",
  Recover = "recover",
}

export type ChatHealthStep = {
  /** The alert's subject, which keys its "already announced" flag. */
  subject: string;
  action: ChatHealthAction;
  message: string;
};

/** The subject of failing answers, whatever the tier. */
export const ANSWERS_SUBJECT = "answers";

/** The subject of a tier left with no model. */
export function unavailableSubject(tier: ChatTier): string {
  return `unavailable-${tier}`;
}

/** Failures in a row once this outcome is counted. */
export function nextFailureCount(previous: number, outcome: ChatOutcome): number {
  if (outcome === ChatOutcome.Answered) return 0;
  if (outcome === ChatOutcome.Failed) return previous + 1;
  // A tier with no model says nothing about whether answers work.
  return previous;
}

/**
 * What to say after this outcome. The alert itself only ever speaks on an
 * edge (`createStallAlert`), so announcing an incident already announced, or
 * recovering one never opened, is a no-op: this only has to say which edges
 * the outcome could be.
 */
export function chatHealthSteps({
  outcome,
  tier,
  failures,
  detail,
}: {
  outcome: ChatOutcome;
  tier: ChatTier;
  /** Failures in a row, this outcome included. */
  failures: number;
  /** The error, for a failure, so the alert says what broke. */
  detail?: string;
}): ChatHealthStep[] {
  switch (outcome) {
    case ChatOutcome.Failed:
      if (failures < CHAT_FAILURE_THRESHOLD) return [];
      return [
        {
          subject: ANSWERS_SUBJECT,
          action: ChatHealthAction.Announce,
          message:
            `⚠️ The AI chat has failed ${failures} answers in a row: readers get an error instead of an answer.` +
            (detail ? `\nLast error: ${clip(detail)}` : ""),
        },
      ];
    case ChatOutcome.Answered:
      return [
        {
          subject: ANSWERS_SUBJECT,
          action: ChatHealthAction.Recover,
          message: "✅ The AI chat is answering again.",
        },
        {
          subject: unavailableSubject(tier),
          action: ChatHealthAction.Recover,
          message: `✅ The AI chat's ${tier} tier has a model to answer on again.`,
        },
      ];
    case ChatOutcome.Unavailable:
      return [
        {
          subject: unavailableSubject(tier),
          action: ChatHealthAction.Announce,
          message: `⚠️ The AI chat's ${tier} tier has no model to answer on: every question is refused as unavailable.`,
        },
      ];
  }
}

/** An error in one line, short enough for a Discord message. */
function clip(detail: string): string {
  const line = detail.replace(/\s+/g, " ").trim();
  return line.length > 300 ? `${line.slice(0, 299)}…` : line;
}
