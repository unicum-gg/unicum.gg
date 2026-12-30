import { incrementUsage } from "@unicum.gg/core/usage/record";
import { UsageMetric } from "@unicum.gg/shared";

export const dynamic = "force-dynamic";

/** The two steps a paid visit can report, and the counter each one adds to. */
const STEPS: Record<string, UsageMetric> = {
  arrival: UsageMetric.AdArrivals,
  profile: UsageMetric.AdProfileViews,
};

/**
 * Count one step of a visit that arrived from a Google Ads click.
 *
 * Unauthenticated on purpose, unlike the routes beside it: the caller is a
 * browser rather than our own bot, so there is no secret it could hold without
 * publishing it. What that costs is that anybody can inflate the tally, and
 * that is the same exposure the creator counter already carries, since anybody
 * can load `/<slug>` in a loop. It is acceptable for the same reason: these
 * figures tell US whether to keep spending, they are published to nobody, and
 * the body can only ever name one of two counters. The step is looked up in a
 * table rather than passed through, so a caller cannot write a key of their own
 * choosing into `usage_daily`.
 *
 * **It is deliberately not analytics**, and that is what lets it run without
 * asking anybody's permission: no visitor, no session, no identity, no click id
 * stored, only two numbers per day. The click id never leaves the browser, and
 * the question it answers (did a paid visit look a player up) needs no more
 * than that. See `@unicum.gg/core/partners/hits` for the same reasoning on the
 * creator links, and `components/script` for why this site carries no Google
 * tag and no consent manager to hang one off.
 *
 * Not `@openapi`-tagged, so it stays out of the public document and the SDK.
 */
export async function POST(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    step?: unknown;
  } | null;
  const metric = typeof body?.step === "string" ? STEPS[body.step] : undefined;
  if (!metric) return Response.json({ error: "invalid_step" }, { status: 400 });
  await incrementUsage(metric);
  return new Response(null, { status: 204 });
}
