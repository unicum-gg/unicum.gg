import assert from "node:assert";
import path from "node:path";
import test, { describe } from "node:test";
import { isGameClientNamespace } from "../../../src/lib/game-vocabulary";
import {
  jsonFiles,
  keysOf,
  LOCALES_DIR,
  readLocale,
  SOURCE_LOCALE,
  valueAt,
} from ".";

/**
 * A short label that ends on a preposition is a heading whose VALUE completes
 * it: "Marked in" heads a battle count, "Marked on" a date. English reads that
 * as a heading and no other language does, because the preposition is the one
 * word that depends on what follows it. The model is handed the label alone,
 * carries the preposition across, and every language prints nonsense above the
 * column: "Marqué dans", "Markiert auf", "Отмечен на", measured on all of them
 * at once on the marks tab (2026-12-23).
 *
 * So a new label of that shape fails here. Either name the value it stands
 * above ("Battles to mark", "Date marked"), or give it a sibling note
 * (`<key>-tip`, `-hint`, `-description`), which the translator sends along as
 * context. The labels below were read in several languages and come back
 * right, mostly because what follows them is a name ("Recorded by" a player,
 * "Listed on" a logo), which is the one case the preposition survives.
 */
const PREPOSITION = /\s(in|on|at|by|for|from|of|as|since|with|to)$/i;
const MAX_WORDS = 4;
const NOTE_SUFFIXES = ["-tip", "-hint", "-description", "-help", ".tip", ".hint", ".description"];

const READ_AND_FINE = new Set([
  "app/battles/battle-page.json:recorded-by",
  "app/battles/battle-page.json:also-reported-by",
  "app/battles/battle-page.json:reported-by",
  "app/bot/page.json:listed-on",
  "app/mcp/page.json:listed-on",
  "components/account/connections.json:log-in",
  "components/battles/detail/personal-score.json:destroyed-by-label",
  "components/clans/detail/tournaments/table.json:played-as",
  "components/clans/finder/board.json:ranked-for",
  "components/coverage/coverage-view.json:tracking-since",
  "components/home/home-page.json:featured-on",
  "components/login-widget.json:login",
  "components/players/detail/overview/battles.json:report.alive-for",
  "components/players/detail/overview/battles.json:destroyed-by-label",
  "components/players/detail/tanks/detail-panel.json:mark-landing-date",
  "components/players/detail/tanks/detail-panel.json:mastery-landing-date",
  "components/players/list/clanless/board.json:previously-in",
  "components/share-modal.json:share-with",
  "components/tanks/detail/cost.json:free-xp-from-tier",
  "components/tanks/detail/shell.json:based-on",
  "components/tanks/detail/videos/source-fields.json:battle-starts-at",
  "components/tanks/detail/viewer/shot.json:treat-it-as",
  "components/videos/edit-dialog.json:log-in",
]);

export function danglingTests() {
  describe("Locales dangling labels", () => {
    test("no short English label ends on a preposition without context", () => {
      const offenders: string[] = [];
      for (const file of jsonFiles(path.join(LOCALES_DIR, SOURCE_LOCALE))) {
        if (isGameClientNamespace(file.replace(/\.json$/, ""))) continue;
        const source = readLocale(SOURCE_LOCALE, file);
        for (const key of keysOf(source)) {
          const value = valueAt(source, key)?.trim();
          if (!value || value.split(/\s+/).length > MAX_WORDS) continue;
          if (!PREPOSITION.test(value)) continue;
          if (READ_AND_FINE.has(`${file}:${key}`)) continue;
          if (NOTE_SUFFIXES.some((suffix) => valueAt(source, key + suffix)))
            continue;
          offenders.push(`${file}: ${key} = ${JSON.stringify(value)}`);
        }
      }
      assert.deepStrictEqual(
        offenders,
        [],
        "Name the value the label stands above, or give it a <key>-tip the translator can read.",
      );
    });

    /**
     * A string that ends on a comma is half a sentence, and the other half is
     * another key: the tournaments intro was "{count} tournaments open on
     * {region} right now," then "from 1v1 ladders...". Each half is translated
     * on its own, in a different request, so neither can agree with the other
     * or move a word across the cut. Write the whole sentence in one key, as
     * many times as it has variants.
     */
    test("no English string stops on a comma", () => {
      const offenders: string[] = [];
      for (const file of jsonFiles(path.join(LOCALES_DIR, SOURCE_LOCALE))) {
        if (isGameClientNamespace(file.replace(/\.json$/, ""))) continue;
        const source = readLocale(SOURCE_LOCALE, file);
        for (const key of keysOf(source)) {
          const value = valueAt(source, key)?.trim();
          if (value?.endsWith(","))
            offenders.push(`${file}: ${key} = ${JSON.stringify(value)}`);
        }
      }
      assert.deepStrictEqual(
        offenders,
        [],
        "One sentence, one key: a sentence cut across two keys is translated as two.",
      );
    });
  });
}
