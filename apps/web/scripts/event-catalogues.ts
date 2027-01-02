// The names the client's event packs add, read for `generate-game-locales`.
// Deep paths, not the barrel: this module is unit tested, and the barrel reaches
// the client, whose `env.ts` validates at import.
import {
  parseArenaCatalogue,
  parseNamedCatalogue,
} from "@unicum.gg/wargaming/source/wot/game-locales";
import { rawUrl, WotSrcBranch } from "@unicum.gg/wargaming/source/wot/mirror";
import { eventPacks } from "./event-packs";

export interface EventCatalogues {
  maps: Record<string, string>;
  equipment: Record<string, string>;
}

export interface EventCatalogueSources {
  /** Every pack that ships a catalogue. */
  packs: () => Promise<string[]>;
  /** One pack's catalogue, "" when the pack ships none. */
  read: (pack: string, catalogue: string) => Promise<string>;
}

/** A pack's catalogue off the mirror: a 404 is an answer, anything else a failure. */
async function readFromMirror(pack: string, catalogue: string): Promise<string> {
  const url = rawUrl(
    WotSrcBranch.EU,
    `sources/res/text/lc_messages/${pack}.${catalogue}.extend.po`,
  );
  const response = await fetch(url);
  if (response.status === 404) return "";
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

/**
 * The names the event modes add, in English.
 *
 * The published branch does not carry these catalogues, so the live client's own
 * English stands in for every language, and any catalogue that does name one
 * wins over it.
 *
 * **A listing that fails rejects, and must never fall back to a list of packs.**
 * It did, onto the five packs known when the listing replaced that list, and the
 * listing is a GitHub API call limited to 60 an hour without a token, which every
 * install, dev start and build spends: each time it was refused the generator
 * wrote the files without the packs missing from that list, `comp7` among them,
 * so the thirty Onslaught reserves left all twenty-nine languages and the next
 * run that could list put them back. The translations workflow committed that
 * back and forth (`351dfccf6` removed them, `634a1b63e` restored them) and every
 * local `pnpm dev` left the same deletion in the working tree. A rejection here
 * is one the caller reads as "nothing could be read", which keeps what is
 * committed: a stale file is right where a partial one is wrong.
 */
export async function eventCatalogues(
  sources: EventCatalogueSources = { packs: eventPacks, read: readFromMirror },
): Promise<EventCatalogues> {
  const packs = await sources.packs();
  const [arenas, artefacts] = await Promise.all([
    Promise.all(packs.map((pack) => sources.read(pack, "arenas"))),
    Promise.all(packs.map((pack) => sources.read(pack, "artefacts"))),
  ]);
  return {
    maps: Object.assign({}, ...arenas.map((text) => parseArenaCatalogue(text).maps)),
    equipment: Object.assign(
      {},
      ...artefacts.map((text) => parseNamedCatalogue(text).names),
    ),
  };
}
