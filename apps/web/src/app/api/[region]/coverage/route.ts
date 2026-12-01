import { isRegion } from "@unicum.gg/wargaming";
import { jsonResponse } from "@/services/openapi/json-response";
import { getCoverageStats } from "@/services/coverage";
import { CoverageResponse } from "./schema.api";
import { measured } from "@/services/perf";

/**
 * Coverage
 * @description How much of the region the tracker covers: player/clan/snapshot counts, refresh-policy health (per activity bucket), 30-day discovery and snapshot trends, and infrastructure size/cost. Cached for 60s server-side. Dates are ISO 8601 strings.
 * @pathParams regionParams
 * @response CoverageResponse
 * @openapi
 * @tag System
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/coverage", () => GET__perf(...args));
}
async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const stats = await getCoverageStats(region);
  // The payload carries `Region`, the documented response only the regions we
  // serve. Identical sets until China was declared, so this narrowing is what
  // that declaration costs at the boundary, and it is safe for the same reason
  // the realm is unreachable: nothing produces a `cn` row.
  return jsonResponse(CoverageResponse, stats as typeof stats & { region: typeof region });
}
