import type { ChatTier } from "@unicum.gg/shared";
import { createStallAlert } from "@unicum.gg/core/cron/stall-alert";
import { getRedisClient } from "@unicum.gg/core/redis";
import { ChatHealthAction, ChatOutcome, chatHealthSteps, nextFailureCount } from "./health-policy";

export { ChatOutcome } from "./health-policy";

/**
 * Where the failures in a row are counted. Redis rather than memory because
 * the web runs as a PM2 cluster: two failures landing on two processes are
 * still two in a row. A week's expiry so a count left by an outage nobody
 * answered since cannot linger for ever.
 */
const FAILURES_KEY = "chat:health:failures";
const FAILURES_TTL_SECONDS = 7 * 24 * 60 * 60;

const alert = createStallAlert({ name: "chat-health", keyPrefix: "chat-health" });

/** Fallback for a process with no Redis (local dev) and for a Redis blip. */
let inProcessFailures = 0;

async function countFailures(outcome: ChatOutcome): Promise<number> {
  inProcessFailures = nextFailureCount(inProcessFailures, outcome);
  const redis = getRedisClient();
  if (!redis || outcome === ChatOutcome.Unavailable) return inProcessFailures;
  try {
    if (outcome === ChatOutcome.Answered) {
      await redis.del(FAILURES_KEY);
      return 0;
    }
    const failures = await redis.incr(FAILURES_KEY);
    await redis.expire(FAILURES_KEY, FAILURES_TTL_SECONDS);
    return failures;
  } catch {
    return inProcessFailures;
  }
}

/**
 * Record what became of a question and say so in `#alerts` on an edge (see
 * `health-policy`). Never throws: the alert must not be what fails an answer.
 */
export async function recordChatOutcome(
  outcome: ChatOutcome,
  tier: ChatTier,
  error?: unknown,
): Promise<void> {
  try {
    const failures = await countFailures(outcome);
    const detail = error === undefined ? undefined : error instanceof Error ? error.message : String(error);
    for (const step of chatHealthSteps({ outcome, tier, failures, detail })) {
      if (step.action === ChatHealthAction.Announce) await alert.announce(step.subject, step.message);
      else await alert.recover(step.subject, step.message);
    }
  } catch (err) {
    console.error("[chat-health] could not record an outcome:", err);
  }
}
