import { isRegion } from "@unicum.gg/wargaming";
import { regionIsOnFirstPass } from "@unicum.gg/shared";
import { jsonResponse } from "@/services/openapi/json-response";
import { peekPlayerCoverage } from "@/services/coverage";
import { PlayerCoverageResponse } from "./schema.api";
import { measured } from "@/services/perf";

/**
 * Player coverage
 * @description How much of the realm's player base has actually been read: accounts held, how many of those hold a career record, and whether the realm is still on its first pass. Read straight off the materialized coverage row and never recomputed, so it is cheap enough to sit in the chrome of every page; the counters are null until that row carries the figure.
 * @pathParams regionParams
 * @response PlayerCoverageResponse
 * @openapi
 * @tag Players
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/players/coverage", () => GET__perf(...args));
}
async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  // A failed read is answered as "not measured" rather than as a 500: the one
  // caller is the notice in the chrome of every page of the realm, so a blip
  // here must cost the figure and never the page.
  const coverage = await peekPlayerCoverage(region).catch((error: unknown) => {
    console.warn(`[player-coverage] ${region} unavailable:`, error);
    return null;
  });
  return jsonResponse(PlayerCoverageResponse, {
    region,
    held: coverage?.held ?? null,
    withCareer: coverage?.withCareer ?? null,
    firstPass: regionIsOnFirstPass(region),
  });
}
