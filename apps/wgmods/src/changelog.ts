// The change log each hub page lists, brought up to the releases.
//
// A version's own notes are not that list. The list lives on the mod and only
// saving the whole mod writes it, so this sends what the edit page's Save
// sends after every pass that finds a release missing from it.
//
// And a save is not a keep: while a version is in review the hub answers the
// save with the new list and drops it again a minute or two later (measured on
// 0.10.0, 2026-11-18: three saves, two undone). So it is asked again on a later
// pass, and Discord hears about a loss once rather than every six hours.
import { withBrowser } from "./browser.js";
import { config } from "./config.js";
import { readAllNotes } from "./github.js";
import { missingNotes, syncChangeLog } from "./hub.js";
import { log } from "./log.js";
import { notify, said } from "./notify.js";
import { readState, updateState } from "./state.js";

/**
 * How old a save must be before its loss is judged. A check five minutes after
 * saving reported 0.10.1 and 0.11.0 kept (2026-12-01) while every pass found
 * them gone again, so the hub is asked on the next pass instead. The floor
 * keeps the publish that follows a pass from judging a seconds-old save.
 */
const JUDGED_AFTER_MS = 60 * 60 * 1000;

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Every page's change log, each failure said out loud rather than swallowed.
 *
 * It used to swallow everything: it logged only when it added something and
 * wrote its failures to the console alone. So a release whose notes never
 * reached the hub said nothing anywhere, and the only way to find out was to
 * look at the page. That is what this is for; the publishing itself was never
 * the part that failed quietly.
 */
export async function updateChangeLog(): Promise<void> {
  let notes;
  try {
    notes = await readAllNotes();
  } catch (error) {
    console.error("[wgmods] reading the releases failed", error);
    await notify(`The wgmods change log could not be updated: ${reason(error)}`);
    return;
  }
  for (const [key, page] of Object.entries(config.pages)) {
    try {
      const last = readState().notesAdded?.[key];
      if (last && Date.now() - last.at >= JUDGED_AFTER_MS) await keptChangeLog(key, page, last.versions);
      const { added, moved, skipped } = await withBrowser((context) => syncChangeLog(context, page, notes));
      // The hub answered, so whatever was said about this page last time is
      // over. Cleared here rather than after the branches below, which return
      // early on the two ordinary outcomes.
      await said(`notes:${key}`, undefined);
      if (skipped) {
        log(`change log ${key}: skipped, ${skipped}`);
        continue;
      }
      if (moved) {
        await notify(
          `Saving the wgmods change log for ${key} (${added.join(", ")}) also changed something else on the mod. ` +
            `The previous state is kept in the data volume.`,
        );
      }
      if (!added.length) {
        log(`change log ${key}: nothing to add, ${notes.length} release(s) read`);
        continue;
      }
      log(`change log ${key}: added ${added.join(", ")}`);
      // Asked again on a later pass rather than trusted: see `JUDGED_AFTER_MS`.
      updateState((state) => {
        state.notesAdded = { ...state.notesAdded, [key]: { versions: added, at: Date.now() } };
      });
    } catch (error) {
      // One page failing must not cost the others theirs.
      console.error(`[wgmods] updating the change log for ${key} failed`, error);
      await said(`notes:${key}`, `The wgmods change log for ${key} could not be updated: ${reason(error)}`);
    }
  }
}

/** Whether the hub kept what the previous save added, asked on a later pass. */
async function keptChangeLog(key: string, page: number, versions: string[]): Promise<void> {
  try {
    const lost = await withBrowser((context) =>
      missingNotes(context, page, versions.map((version) => ({ version, body: "" }))),
    );
    await said(
      `lost:${key}`,
      lost.length
        ? `wgmods accepted the change log for ${key} (${lost.join(", ")}) and dropped it again before the next ` +
          `pass. The hub does that while a version is in review; every pass puts it back, and this says so once ` +
          `rather than every six hours.`
        : undefined,
    );
  } catch (error) {
    console.error(`[wgmods] checking the change log for ${key} failed`, error);
  }
}
