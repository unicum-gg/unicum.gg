import { createHash } from "node:crypto";
import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";
import { isRegion, type Region } from "@unicum.gg/wargaming";
import { normaliseBattleId } from "@unicum.gg/core/battles/ingest";
import {
  fetchReplay,
  fetchReplayView,
  replayBattle,
  replayViewKey,
  storeReplayView,
} from "@unicum.gg/core/battles/replays";
import { REPLAY_VIEW_FORMAT } from "@unicum.gg/core/battles/replay-objects";
import { drawing } from "@unicum.gg/core/battles/read";
import { minimapsByArena } from "@unicum.gg/core/wargaming/wot/maps/index";
import { measured } from "@/services/perf";
import { jsonResponse } from "@/services/openapi/json-response";
import { BattleReplayResponse, battleReplayQuery } from "./schema.api";
import { decodeReplayView, type ReplayView } from "./decode";
import { TICKS } from "./ticks";

export const dynamic = "force-dynamic";

/**
 * The shape of this answer, bumped whenever a field is added or renamed.
 *
 * It rides in the ETag, which is what makes a format change reach people. The
 * first version of this route answered `immutable` and then changed shape
 * twice; every browser holding the old body kept drawing a stale map for as
 * long as the cache lasted, while the server had been right all along. With
 * the version in the validator, an old body simply fails to match and is
 * replaced on the next request.
 *
 * It also names the decoded answer kept beside each replay
 * (`replayViewKey`), so **bump it for any change to what the answer holds,
 * not only its shape**: a fix to the replay parser in `@unicum.gg/shared`
 * changes no field and still changes the values, and every kept answer would
 * go on serving the old ones until this moves. The number itself lives in
 * core (`REPLAY_VIEW_FORMAT`) so the account erasure can find every answer
 * kept beside a replay it deletes.
 */
const FORMAT = REPLAY_VIEW_FORMAT;

/**
 * Always revalidate, and the ETag decides.
 *
 * Not a long `max-age`: a battle never changes but the SHAPE of this answer
 * does, and a body cached by time cannot be told it is out of date. The
 * round trip costs a 304 with no body and no decode, which is cheap enough to
 * pay every time for an answer that is never quietly wrong.
 */
const CACHE = { "cache-control": "public, max-age=0, must-revalidate" };

/**
 * Where everybody was, for the 2D viewer, out of this battle's archived replay.
 *
 * **The decoded positions, never the file.** Two reasons, and the second is
 * the one that decides it: the positions are a few hundred kilobytes against
 * the file's 1.3 MB, and the file carries the whole packet stream the client
 * received, including the battle chat. Handing that out would publish what
 * thirty people typed, which nothing on this site asks for and nobody
 * consented to beyond the replay being kept.
 *
 * 404 when no replay was archived, which is the ordinary case: the player's
 * client only writes one when recording is on, one of the thirty needs to have
 * sent it, and the archive has a quota.
 */
/**
 * Battle replay
 * @description Where every vehicle was through a battle, for the 2D viewer, decoded from the replay file the players' own clients recorded. The decoded positions and nothing else: the file itself carries the whole packet stream the recording client received, the battle chat included, which is not published. 404 when no replay was kept for this battle, which is the ordinary case, since one exists only when a player who was there had recording on and shared it.
 * @pathParams battleParams
 * @queryParams battleReplayQuery
 * @response BattleReplayResponse
 * @tag Players
 * @openapi
 */
export async function GET(...args: Parameters<typeof GET__perf>) {
  return measured("GET /{region}/battles/{id}/replay", () => GET__perf(...args));
}

async function GET__perf(
  _req: Request,
  { params }: { params: Promise<{ region: string; id: string }> },
): Promise<Response> {
  const { region, id } = await params;
  if (!isRegion(region)) {
    return Response.json({ error: "invalid_region" }, { status: 400 });
  }
  if (!/^[0-9]{1,20}$/.test(id)) {
    return Response.json({ error: "invalid_battle" }, { status: 400 });
  }

  const query = battleReplayQuery.safeParse(
    Object.fromEntries(new URL(_req.url).searchParams),
  );
  if (!query.success) {
    return Response.json({ error: "invalid_recorder" }, { status: 400 });
  }
  const battle = await replayBattle(
    region as Region,
    normaliseBattleId(id),
    query.data.recorder,
  );
  if (!battle) {
    return Response.json({ error: "no_replay" }, { status: 404 });
  }

  // Answered before anything is decoded. The validator is the object's key
  // and the format's version, neither of which needs the file opened: a
  // battle's replay never changes, so a match means the client's copy is
  // still exactly right and a megabyte of Blowfish can be skipped.
  const etag = `W/"${FORMAT}-${createHash("sha1").update(battle.key).digest("base64url")}"`;
  if (_req.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: { etag, ...CACHE } });
  }

  // How many ticks apart the points handed back are, at the least.
  //
  // The full answer is 730 KB of which 729 is tracks: 48 791 points over 32
  // vehicles, roughly four a second each. The site's viewer wants that -- it
  // scrubs, zooms and interpolates. A caller drawing a small map in a game's
  // results screen does not, and 730 KB is a lot to push through an interface
  // model that was built for a few hundred bytes.
  //
  // `?every=<seconds>` thins them: the first point of each window is kept,
  // plus the last point of the track, so a vehicle still ends where it died.
  // Everything else about the answer is unchanged, so one reader can ask for
  // less without a second route to keep in step with this one.
  const every = Number(new URL(_req.url).searchParams.get("every") ?? 0);
  const stride =
    Number.isFinite(every) && every > 0 ? Math.round(every * TICKS) : 0;

  // The kept answer when there is one. Only for the full answer: a thinned one
  // is asked for by callers outside the site, rarely, and keeping one per
  // stride would multiply the objects for no reader in particular.
  const viewKey = replayViewKey(battle.key, FORMAT);
  let view = stride === 0 ? await readKeptView(viewKey) : null;

  if (!view) {
    const file = await fetchReplay(battle.key);
    if (!file) {
      // The row points at an object the bucket no longer has: retention removed
      // it, or it was never written. Not a 500, because nothing is broken for
      // the reader; there is simply nothing to draw.
      return Response.json({ error: "no_replay" }, { status: 404 });
    }
    const decoded = await decodeReplayView(battle, file, stride);
    if ("error" in decoded) {
      return Response.json({ error: decoded.error }, { status: decoded.status });
    }
    view = decoded.view;
    // Not awaited: the reader has their answer either way, and a write that
    // fails only means the next view decodes again, as every view used to.
    if (stride === 0) void keepView(viewKey, view);
  }

  return jsonResponse(
    BattleReplayResponse,
    {
      ...view,
      // The map and its extent, so a caller can place these positions without
      // resolving the arena itself. The viewer on the site gets them from the
      // battle it already loaded; a caller with nothing but this answer -- the
      // game's own results screen, for one -- would otherwise have to guess a
      // scale from the points, which puts every vehicle slightly wrong. Added
      // here rather than kept with the rest, because the arena catalogue can
      // change under a battle that never does.
      ...drawing((await minimapsByArena(region)).get(battle.mapName), battle.gameplayId),
    },
    { headers: { etag, ...CACHE } },
  );
}

const gzipAsync = promisify(gzip);
const gunzipAsync = promisify(gunzip);

/** The kept answer, or null when it is absent or will not read. */
async function readKeptView(key: string): Promise<ReplayView | null> {
  const kept = await fetchReplayView(key);
  if (!kept) return null;
  try {
    return JSON.parse((await gunzipAsync(kept)).toString("utf8")) as ReplayView;
  } catch {
    // A truncated or foreign object: decode the file instead, and the write
    // that follows replaces it.
    return null;
  }
}

/** Keep one decoded answer beside its replay, best-effort. */
async function keepView(key: string, view: ReplayView): Promise<void> {
  try {
    await storeReplayView(key, await gzipAsync(JSON.stringify(view)));
  } catch {
    // Nothing to do: the next view decodes again.
  }
}
