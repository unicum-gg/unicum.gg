import {
  PlayerDetailLiveStatus,
  loadPlayerDetailLive,
} from "@unicum.gg/core/players/detail";
import {
  ASSEMBLY_REFUSED,
  assemblePlayerDetailOnce,
  getCachedPlayerDetailJson,
  waitForAssemblySlot,
} from "@unicum.gg/core/players/detail-cache";
import { jsonResponse } from "@/services/openapi/json-response";
import { measured } from "@/services/perf";
import { traced, tracedSync } from "@unicum.gg/core/lib/perf-trace";
import { isRegion } from "@unicum.gg/wargaming";
import { PlayerDetailResponse } from "./schema.api";
import {
  NOT_ASSEMBLED_RETRY_SECONDS,
  STILL_LOADING_RETRY_SECONDS,
} from "@/lib/still-loading";

/**
 * What a successful answer carries. The three 200 paths share it; the 403, 404,
 * 502 and the two 503s do not, so nothing short-lived is ever cached.
 *
 * **`s-maxage` is the whole point of this constant.** Without it Cloudflare
 * answers `cf-cache-status: DYNAMIC` and every single call reaches the origin,
 * which on the busiest endpoint we have (measured 2026-12-28: 11,193 calls in
 * eight minutes, 23 a second) is 23 renders a second of a payload that is
 * identical for everybody. It is public (`access-control-allow-origin: *`),
 * varies on nothing about the reader, and eight other endpoints already set
 * this, so its absence here was an omission rather than a decision.
 *
 * Sixty seconds is FRESHER than what the endpoint already serves, which is the
 * reason it is safe: the assembled payload is held in Redis for an hour, so a
 * reader was already being handed something up to an hour old. The browser
 * itself is told not to cache (`max-age=0`) because `LiveSync` pushes it the
 * refreshed figures over SSE, which is a better answer than a stale tab.
 */
const JSON_HEADERS = {
  "content-type": "application/json",
  "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
} as const;

// How long this handler will WAIT for a cold assembly. The work is not
// cancelled: it keeps running and records what it fetched, so the retry this
// answer invites lands on a warm cache.
//
// It exists because the wait is what costs us. On 2026-09-15 a single request
// here ran 1373 seconds holding its payload, which exhausted a worker's V8 heap
// and, worker by worker, took the whole cluster down. Cloudflare cuts the
// connection at 100s regardless, so past that point we were spending memory on
// an answer nobody could receive. 30s is well inside that and well past a
// healthy cold fetch (~1s warm, seconds cold).
const COLD_DEADLINE_MS = 30_000;

/**
 * Player detail
 * @description Full player detail for a region: profile, random-battles totals with 24h/7d/30d period diffs, derived per-tank-breakdown stats (average tier, assistance damages, WN7/WN8/WNX), the tank-by-tank table with all three ratings, the tanks lifting or dragging the overall rating, rating history, clan history, and every non-random game mode's totals. Works for ANY player: cached data is served immediately; on a cold cache the account is resolved on Wargaming, fetched live and recorded (which also starts tracking it). 403 with error "account_locked" when the account exists but Wargaming has locked it (no stats available), 410 with error "profile_removed" when its owner removed their profile from unicum.gg, 404 only when Wargaming doesn't know the nickname either. Dates are ISO 8601 strings.
 * @pathParams playerLiveParams
 * @response PlayerDetailResponse
 * @tag Players
 * @openapi
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ region: string; nickname: string }> },
) {
  return measured("GET /api/{region}/players/{nickname}", async () => {
    const { region, nickname } = await params;
    if (!isRegion(region)) {
      return Response.json({ error: "invalid_region" }, { status: 400 });
    }
    const decoded = decodeURIComponent(nickname);

    // The payload is metric-agnostic (liftDrag + ratingHistory carry all three
    // metrics; the client picks the active one), so the cache key is per-player,
    // not per-metric. Short-TTL cache of the serialized payload; a completed
    // refresh busts the key (recordCurrentSnapshot), so it is never staler than
    // the DB.
    const cached = await getCachedPlayerDetailJson(region, decoded);
    if (cached) return new Response(cached, { headers: JSON_HEADERS });

    try {
      // Dates serialize to ISO strings here and are revived client-side by
      // parsing with the shared `PlayerDetailResponse` schema (z.coerce.date).
      // Traced so the Server-Timing header separates the assembly (a cache miss)
      // from a bare cache hit.
      //
      // Shared per player: a retry joins the assembly already running instead
      // of starting a second one, and that assembly publishes its payload to the
      // cache when it lands rather than when a caller is still there to receive
      // it. Both halves are what turned a slow page into an outage on
      // 2026-10-27, see `assemblePlayerDetailOnce`.
      const start = () =>
        assemblePlayerDetailOnce(
          region,
          decoded,
          () => loadPlayerDetailLive(region, decoded),
          (r) =>
            r.status === PlayerDetailLiveStatus.Found
              ? tracedSync("serialize", () => JSON.stringify(r.detail))
              : null,
        );
      let shared = start();
      // Refused because this process is already assembling as many different
      // players as it can finish quickly. A refusal costs the reader a 500, so
      // wait briefly for a slot rather than losing a race nobody entered: first
      // re-read the cache, since another process may have published this player
      // while we were full, then hold for a slot. The wait holds a connection
      // and never an assembly, which is why it is safe to let it queue.
      if (shared === ASSEMBLY_REFUSED) {
        const republished = await getCachedPlayerDetailJson(region, decoded);
        if (republished) {
          return new Response(republished, { headers: JSON_HEADERS });
        }
        if (await traced("await slot", () => waitForAssemblySlot())) {
          shared = start();
        }
      }
      if (shared === ASSEMBLY_REFUSED) {
        return Response.json(
          { error: "still_loading" },
          {
          status: 503,
          headers: { "retry-after": String(STILL_LOADING_RETRY_SECONDS) },
        },
        );
      }
      const assembled = await traced("loadPlayerDetailLive", () =>
        shared.wait(COLD_DEADLINE_MS),
      );
      // Not an error state: the assembly is still running and will store what it
      // fetches. 503 + Retry-After says "ask again", where 504 would read as a
      // dead upstream and 404 would be a lie that the client could cache.
      if (assembled === null) {
        return Response.json(
          { error: "still_loading" },
          {
          status: 503,
          headers: { "retry-after": String(STILL_LOADING_RETRY_SECONDS) },
        },
        );
      }
      const { result, json } = assembled;
      // Known account, not fetched yet, on a realm that will not fetch it
      // while the reader waits. The same answer as a refused slot above and
      // for the same reason: the row is real, so a 404 would be a lie the
      // client could cache. See `allowsColdAssembly`.
      if (result.status === PlayerDetailLiveStatus.Pending) {
        return Response.json(
          { error: "still_loading" },
          {
            status: 503,
            headers: { "retry-after": String(NOT_ASSEMBLED_RETRY_SECONDS) },
          },
        );
      }
      if (result.status === PlayerDetailLiveStatus.Unknown) {
        return Response.json({ error: "not_found" }, { status: 404 });
      }
      // Its owner removed this profile from the site (or Wargaming deleted the
      // account while its name still resolves). 410 rather than 404: the
      // name is real and the absence is deliberate, which a client should be
      // able to say rather than read as a typo.
      if (result.status === PlayerDetailLiveStatus.Removed) {
        return Response.json(
          { error: "profile_removed", nickname: result.nickname },
          { status: 410 },
        );
      }
      if (result.status === PlayerDetailLiveStatus.Locked) {
        return Response.json(
          {
            error: "account_locked",
            nickname: result.nickname,
            accountId: result.accountId,
          },
          { status: 403 },
        );
      }
      // The shared assembly already serialized this payload and cached it;
      // the fallback only covers a serializer that declined, which Found never
      // does. jsonResponse keeps its dev-only schema-drift check on the miss.
      if (process.env.NODE_ENV !== "production") {
        jsonResponse(PlayerDetailResponse, result.detail);
      }
      return new Response(json ?? JSON.stringify(result.detail), {
        headers: JSON_HEADERS,
      });
    } catch (err) {
      console.error(`[api/${region}/players/${decoded}] failed:`, err);
      return Response.json({ error: "upstream_failure" }, { status: 502 });
    }
  });
}
