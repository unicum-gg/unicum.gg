import { preload } from "swr";
import type { Region } from "@unicum.gg/wargaming";
import { unicum } from "@/services/sdk";
import type { Motion } from "./replay-types";

/**
 * One battle's replay read, named once so the viewer and the prefetch below
 * share a cache key: two spellings of the key would be two requests.
 *
 * Through the SDK like every other read on this page: a hand-written fetch
 * against our own API is the one thing this repo does not allow, because the
 * response type would stop being generated from the served spec. `.url()` is
 * side-effect-free by contract, so naming the key costs nothing.
 */
export function replayRead(region: Region, battleId: string, recorder?: number) {
  const request = () => unicum.region(region).battles(battleId).replay(recorder);
  return {
    key: request().url(),
    fetch: () => request().then((r) => r as unknown as Motion),
  };
}

/**
 * Start reading the replay before its tab is opened.
 *
 * The answer takes up to a couple of seconds the first time a battle is
 * viewed (the server decodes the file once, then keeps the result), and the
 * tab used to ask for it only on the click, so a reader watched a skeleton for
 * the whole of it. Asked for as soon as the battle opens instead, the answer
 * is usually there by the time the tab is clicked. SWR dedupes it: the viewer
 * mounting while this is in flight joins the same request.
 */
export function preloadReplay(region: Region, battleId: string, recorder?: number) {
  const { key, fetch } = replayRead(region, battleId, recorder);
  preload(key, fetch);
}
