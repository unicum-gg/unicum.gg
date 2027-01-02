import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { ChatTier } from "@unicum.gg/shared";
import {
  ANSWERS_SUBJECT,
  CHAT_FAILURE_THRESHOLD,
  ChatHealthAction,
  ChatOutcome,
  chatHealthSteps,
  nextFailureCount,
  unavailableSubject,
} from "./health-policy";

const FREE = "free" as ChatTier;
const SUPPORTER = "supporter" as ChatTier;

/** Walk a run of outcomes the way the recorder does, returning the announcements. */
function announcements(outcomes: ChatOutcome[]): string[] {
  let failures = 0;
  const said: string[] = [];
  for (const outcome of outcomes) {
    failures = nextFailureCount(failures, outcome);
    for (const step of chatHealthSteps({ outcome, tier: FREE, failures })) {
      if (step.action === ChatHealthAction.Announce) said.push(step.subject);
    }
  }
  return said;
}

describe("nextFailureCount", () => {
  test("an answer resets the run, a failure extends it", () => {
    assert.equal(nextFailureCount(3, ChatOutcome.Answered), 0);
    assert.equal(nextFailureCount(3, ChatOutcome.Failed), 4);
  });

  test("a tier with no model says nothing about whether answers work", () => {
    assert.equal(nextFailureCount(1, ChatOutcome.Unavailable), 1);
  });
});

describe("chatHealthSteps", () => {
  test("one failure is a blip and says nothing", () => {
    assert.deepEqual(announcements([ChatOutcome.Failed]), []);
  });

  test("two failures in a row raise the alert, as the 2026-12-30 outage would have", () => {
    assert.equal(CHAT_FAILURE_THRESHOLD, 2);
    assert.deepEqual(announcements([ChatOutcome.Failed, ChatOutcome.Failed]), [ANSWERS_SUBJECT]);
  });

  test("failures an answer separates are not in a row", () => {
    assert.deepEqual(
      announcements([ChatOutcome.Failed, ChatOutcome.Answered, ChatOutcome.Failed]),
      [],
    );
  });

  test("the alert carries the error on one line", () => {
    const [step] = chatHealthSteps({
      outcome: ChatOutcome.Failed,
      tier: FREE,
      failures: 2,
      detail: "Reference not found:\n  #/components/schemas/tournamentGameModeField",
    });
    assert.match(step!.message, /Last error: Reference not found: #\/components\/schemas\/tournamentGameModeField$/);
  });

  test("a tier with no model is announced at once, keyed on its tier", () => {
    const steps = chatHealthSteps({ outcome: ChatOutcome.Unavailable, tier: FREE, failures: 0 });
    assert.deepEqual(
      steps.map((s) => [s.subject, s.action]),
      [[unavailableSubject(FREE), ChatHealthAction.Announce]],
    );
  });

  test("an answer clears the failures and its own tier's pause, not the other tier's", () => {
    const steps = chatHealthSteps({ outcome: ChatOutcome.Answered, tier: SUPPORTER, failures: 0 });
    assert.deepEqual(
      steps.map((s) => [s.subject, s.action]),
      [
        [ANSWERS_SUBJECT, ChatHealthAction.Recover],
        [unavailableSubject(SUPPORTER), ChatHealthAction.Recover],
      ],
    );
  });
});
