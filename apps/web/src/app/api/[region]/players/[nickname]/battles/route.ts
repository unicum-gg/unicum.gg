import { isRegion } from "@unicum.gg/wargaming";
import { isBattlesHidden } from "@unicum.gg/core/battles/privacy";
import {
  MAX_RECENT_BATTLES,
  RECENT_BATTLES,
  countPlayerBattles,
  recentBattlesOf,
} from "@unicum.gg/core/battles/read";
import { resolveAccountIdByNickname } from "@unicum.gg/core/players/resolve-account";
import { jsonResponse } from "@/services/openapi/json-response";
import { PlayerBattlesResponse } from "./schema.api";
import { contentLanguage, interfaceLanguage } from "@/services/openapi/locale";
import { pictureBattleRows } from "@/services/battles/rows";
import { measured } from "@/services/perf";
import { traced } from "@unicum.gg/core/lib/perf-trace";
import { playerBattleFacets } from "@unicum.gg/core/battles/filters";
import { battleFilterFrom } from "@/services/battles/filter";
import { isOwner } from "@/services/battles/owner";

/**
 * Player battles
 * @description A player's most recent battles: the map, the mode, the vehicle they brought and what it did, newest first. Wargaming publishes an account's running totals and nothing about a single battle, so every battle here exists only because somebody who was in it runs the unicum.gg mod and shares them. A player's history therefore begins the day someone in their battles started sharing, and an empty list means nobody has, not that they have not played. A player may keep this list to themselves: it then answers `hidden: true` with no battles to anyone but them, signed in. 404 when the nickname is unknown in this region.
 * @pathParams playerLiveParams
 * @queryParams playerBattlesQuery
 * @response PlayerBattlesResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/players/{nickname}/battles", () =>
    GET__perf(...args),
  );
}
async function GET__perf(
  req: Request,
  { params }: { params: Promise<{ region: string; nickname: string }> },
) {
  const { region, nickname } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  const decoded = decodeURIComponent(nickname);
  const query = new URL(req.url).searchParams;
  const asked = Number(query.get("limit"));
  const limit = Math.min(
    Number.isFinite(asked) && asked > 0 ? Math.trunc(asked) : RECENT_BATTLES,
    MAX_RECENT_BATTLES,
  );
  const askedPage = Number(query.get("page"));
  const page = Number.isInteger(askedPage) && askedPage > 0 ? askedPage : 1;
  const filter = battleFilterFrom(query);

  try {
    // Instrumented after the first two spans accounted for only 42% of the
    // request: measured on 222 calls in production, 2026-12-31, the reads are
    // 320ms at the median and the picturing is 0ms, against a total of 868ms,
    // so 546ms was happening somewhere these did not look. This resolve can
    // reach Wargaming for a nickname our tables do not hold, which one trace in
    // that sample shows at 630ms, and nothing said how often.
    const account = await traced("battles: resolve account", () =>
      resolveAccountIdByNickname(region, decoded),
    );
    if (!account) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    // The resolver answers null when it found the account without a name to
    // go with it, which a rename history lookup can. The asked-for name is
    // then the only one there is, and it is the one the reader typed.
    const nicknameNow = account.nickname ?? decoded;

    // A private list is answered per reader, so neither of its two answers may
    // sit in a shared cache: the owner's would be served to the next visitor,
    // and the refusal would be served to the owner.
    // The privacy flag and the list are read TOGETHER, both of them needing
    // nothing but the account id. They were one after the other, and measured on
    // 400 calls in production, 2026-12-31, that cost 19ms at the median and
    // 437ms at the 90th for a question answered by a table of seventeen rows.
    //
    // What it trades is reading a list that a refusal then throws away, and the
    // trade is only worth making because of how rare that is: `loadout_privacy`
    // holds 17 rows, 13 of them hidden, against millions of accounts, so the
    // wasted read happens for thirteen players and the saving for everybody
    // else. The answer itself does not move: a refused reader still gets the
    // same empty, uncached payload, from the same flag.
    const [hidden, read] = await Promise.all([
      traced("battles: privacy", () =>
        isBattlesHidden(`${region}-${account.accountId}`),
      ),
      traced("battles: reads", () =>
        Promise.all([
          recentBattlesOf(
            region,
            account.accountId,
            limit,
            (page - 1) * limit,
            filter,
          ),
          countPlayerBattles(region, account.accountId, filter),
          // Only for a page that draws the filters: the overview's ten battles
          // have no use for them and are read on every profile view.
          query.get("facets") === "true"
            ? playerBattleFacets(region, account.accountId)
            : Promise.resolve(undefined),
        ]),
      ),
    ]);
    const owner =
      hidden && (await traced("battles: owner", () => isOwner(region, account.accountId)));
    if (hidden && !owner) {
      return jsonResponse(
        PlayerBattlesResponse,
        {
          accountId: account.accountId,
          nickname: nicknameNow,
          total: 0,
          battles: [],
          hidden,
        },
        { headers: { "cache-control": "private, no-store" } },
      );
    }

    const [battles, total, facets] = read;
    const served = interfaceLanguage(req);
    const pictured = await traced("battles: picture rows", () =>
      pictureBattleRows(region, battles, served),
    );

    // Short, because the next battle is minutes away and a stale list is the
    // one thing a player checking their own page will notice. Short rather
    // than none, because a page load asks for this alongside everything else
    // and a reader refreshing twice should not cost two index probes.
    return jsonResponse(
      PlayerBattlesResponse,
      {
        accountId: account.accountId,
        nickname: nicknameNow,
        total,
        ...(facets ? { facets } : {}),
        ...(hidden ? { hidden } : {}),
        // `devices` is pulled OUT of the spread rather than written over it:
        // the database layer hands back catalogue KEYS under that name and
        // this answer carries PICTURES, so spreading first would put both
        // shapes in the type and neither reader would know which it had.
        battles: pictured,
      },
      contentLanguage(served, {
        headers: {
          "cache-control": hidden ? "private, no-store" : "public, max-age=60",
        },
      }),
    );
  } catch (err) {
    console.error(`[api/${region}/players/${decoded}/battles] failed:`, err);
    return Response.json({ error: "upstream_failure" }, { status: 502 });
  }
}
