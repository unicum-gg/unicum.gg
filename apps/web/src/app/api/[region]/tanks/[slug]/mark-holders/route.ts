import { isRegion } from "@unicum.gg/wargaming";
import { getTankRow } from "@unicum.gg/core/wargaming/wot/tanks/dataset";
import { getTankMarkHolders } from "@unicum.gg/core/wargaming/wot/players/top/by-tank/marks-read";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { TankMarkHolders } from "./schema.api";

export const dynamic = "force-dynamic";

/**
 * Tank mark holders
 * @description The players holding Marks of Excellence on one vehicle. The three-mark holders running the unicum.gg mod lead, by their exact mark percentage. Then up to 500 per vehicle, the three-mark holders who took the fewest battles to earn it first and the two-mark and one-mark holders only where there are not enough of them to fill the list, ties broken on combined damage per battle (damage plus spotting and tracking assistance, what the marks are measured on), with their record on the vehicle. The battles are an upper bound read from the first snapshot already carrying the mark, and say whether we saw the mark land or found it already there. Ranked nightly over the players we track with at least 100 battles on it, the population the holder counts of the tank's server statistics are taken over; marks are read from the Wargaming portal, so a player nobody has looked up is absent rather than unmarked. 404 if the region's catalogue has no vehicle with this slug.
 * @pathParams tankParams
 * @response TankMarkHolders
 * @tag Tanks
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/tanks/{slug}/mark-holders", () => GET__perf(...args));
}
async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string; slug: string }> },
) {
  const { region, slug } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const row = await getTankRow(region, decodeURIComponent(slug));
  if (!row) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  const data = await getTankMarkHolders(region, row.identity.tankId);
  return jsonResponse(TankMarkHolders, data, {
    // The ranking moves nightly; the mod's progress beside it moves with each
    // garage upload, which ten minutes keeps close enough.
    headers: { "cache-control": "public, max-age=600" },
  });
}
