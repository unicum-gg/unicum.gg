import {
  DEFAULT_TANKS_BOARD_SORT,
  isTanksBoardSort,
  TANKS_BOARD_MIN_BATTLES,
} from "@unicum.gg/shared";
import { jsonResponse } from "@/services/openapi/json-response";
import * as S from "@/services/openapi/schemas";
import { attachPlayerBadges } from "@/services/players/attach-badges";
import { getTanksBoard } from "@unicum.gg/core/players/tanks-board";
import { getTanksBoardMeta } from "@unicum.gg/core/players/tanks-board-meta";
import { isRegion } from "@unicum.gg/wargaming";
import { TanksBoardResponse } from "./schema.api";
import { measured } from "@/services/perf";

/**
 * Tanks leaderboard
 * @description Players ranked by how many tanks they have played, in total or at one tier, with their verified garage beside it where one exists. `tiers` names the tier columns, `coverage` says which accounts the ranking is drawn from.
 *
 * One line, because next-openapi-gen keeps only the first line of a
 * `@description`.
 *
 * "Played" is what Wargaming publishes about any account: a tank with at
 * least one battle in it, sold ones included. What an account holds today is
 * only readable for the accounts that signed in or run the mod, so it rides
 * each row as `garage` rather than being the ranking.
 * @pathParams regionParams
 * @queryParams tanksBoardQuery
 * @response TanksBoardResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/players/tanks", () => GET__perf(...args));
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string }> },
) {
  const { region } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }

  const url = new URL(req.url);
  const limit = Math.max(
    1,
    Math.min(
      S.PLAYERS_TOP_MAX_LIMIT,
      Number(url.searchParams.get("limit")) || S.TOP_DEFAULT_LIMIT,
    ),
  );
  const sortParam = url.searchParams.get("sort") ?? "";
  const sort = isTanksBoardSort(sortParam) ? sortParam : DEFAULT_TANKS_BOARD_SORT;
  const lang = url.searchParams.get("lang");
  const strict = url.searchParams.get("strict") === "true";

  try {
    const [results, meta] = await Promise.all([
      getTanksBoard(region, { sort, limit, language: lang, strict }),
      getTanksBoardMeta(region),
    ]);
    const { coverage } = meta;
    return jsonResponse(TanksBoardResponse, {
      results: (await attachPlayerBadges(region, results)).map((row) => ({
        ...row,
        garage_verified_at: row.garage_verified_at?.toISOString() ?? null,
        measured_at: row.measured_at.toISOString(),
      })),
      tiers: meta.tiers,
      languages: meta.languages,
      coverage: {
        ranked: coverage.ranked,
        tracked: coverage.tracked,
        verified: coverage.verified,
        min_battles: TANKS_BOARD_MIN_BATTLES,
        newest: coverage.newest?.toISOString() ?? null,
        oldest: coverage.oldest?.toISOString() ?? null,
      },
    });
  } catch (err) {
    console.error(`[api/${region}/players/tanks] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
