import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test, { describe } from "node:test";
import {
  GLOSSARY_TERM_LOCALES,
  KNOWN_CATALOGUE_ERRORS,
  glossaryEntries,
  glossaryTerms,
  glossaryTitle,
} from "../../../scripts/glossary-terms";
import { cataloguedNames, localizedNumbers } from "../../../scripts/translation-rules";
import {
  GENERATED_DIR,
  jsonFiles,
  keysOf,
  LOCALES_DIR,
  pendingTranslations,
  readLocale,
  SOURCE_LOCALE,
  targetLocales,
  valueAt,
} from ".";

/** One spelling of the apostrophe: the glossary writes the keyboard's and the
 * interface U+2019, which is a house style rather than a disagreement. */
const straight = (value: string): string => value.replace(/’/g, "'").trim();

function vocabularyOf(locale: string): Record<string, unknown> {
  const file = path.join(LOCALES_DIR, locale, "game", "vocabulary.json");
  if (!fs.existsSync(file)) return {};
  return readLocale(locale, path.join("game", "vocabulary.json"));
}

export function glossaryTests() {
  describe("Locales glossary", () => {
    /**
     * A tooltip and the label it hangs off are one reading, so they must use
     * one word. The interface and the glossary were translated by two scripts
     * that never read each other, and a French table headed "Moy. niveau" sat
     * under a tooltip titled "Rang moyen". The translator now takes the
     * glossary's title as a decided term (`glossary-terms.ts`), and this is
     * what holds it to that, for the labels that are nothing but the term.
     *
     * Only where the glossary is trusted to decide, and never against the
     * game's own name, which outranks it on both sides.
     */
    test("a label naming a glossary entry uses the entry's title", () => {
      const source = vocabularyOf(SOURCE_LOCALE);
      const offenders: string[] = [];
      for (const locale of GLOSSARY_TERM_LOCALES) {
        const terms = glossaryTerms(locale);
        const names = cataloguedNames(source, vocabularyOf(locale));
        for (const file of jsonFiles(path.join(LOCALES_DIR, SOURCE_LOCALE))) {
          if (file.startsWith(`game${path.sep}`) || file.startsWith(GENERATED_DIR))
            continue;
          const target = path.join(LOCALES_DIR, locale, file);
          if (!fs.existsSync(target)) continue;
          const english = readLocale(SOURCE_LOCALE, file);
          const theirs = readLocale(locale, file);
          for (const key of keysOf(english)) {
            const from = valueAt(english, key)?.trim();
            if (!from || names.has(from)) continue;
            const want = terms.get(from);
            const have = valueAt(theirs, key);
            if (want === undefined || have === undefined) continue;
            if (straight(have) !== straight(want))
              offenders.push(`${locale}/${file} :: ${key}: "${have}" where the glossary says "${want}"`);
          }
        }
      }
      assert.deepStrictEqual(offenders, []);
    });

    /**
     * The other direction: a glossary entry about one of the game's own names
     * is titled with it. Applies to every language, since the catalogue is the
     * authority everywhere and a title left in English ("Onslaught" on a
     * Spanish page whose board reads "Asedio") is the same contradiction.
     */
    test("a glossary entry about a game name is titled with it", () => {
      const source = vocabularyOf(SOURCE_LOCALE);
      const english = glossaryEntries(SOURCE_LOCALE);
      const offenders: string[] = [];
      for (const locale of targetLocales) {
        const names = cataloguedNames(source, vocabularyOf(locale));
        for (const [entry, file] of glossaryEntries(locale)) {
          const sourceFile = english.get(entry);
          if (!sourceFile) continue;
          const from = glossaryTitle(fs.readFileSync(sourceFile, "utf-8"));
          const own = from ? names.get(from) : undefined;
          if (own === undefined || KNOWN_CATALOGUE_ERRORS.has(`${locale}:${from}`))
            continue;
          const title = glossaryTitle(fs.readFileSync(file, "utf-8")) ?? "";
          if (straight(title) !== straight(own))
            offenders.push(`${locale}/${entry}: "${title}" where the game says "${own}"`);
        }
      }
      assert.deepStrictEqual(offenders, []);
    });

    /**
     * The 36 trees hold the same entries.
     *
     * Nothing else looks. The JSON tree has `completeness`, and the glossary
     * had no equivalent, so an entry could sit in English alone and the only
     * symptom was a page of English prose under translated chrome, on a reader
     * no review here has. Five were in that state when this was written, two of
     * them reached by three redirects apiece: the Rampage rename replaced `hr`
     * and `hrb` with `mr` and deleted 71 translated files, correctly, since
     * their prose asserted the battle royale the rename existed to deny, and
     * the translator that should have rewritten them read its source tree from
     * the wrong path and reported "0 to write" on every run.
     *
     * The other direction matters as much and is rarer: an entry a language
     * holds after English has dropped it is a page that answers in 35 languages
     * and 404s in the one it was written in.
     */
    test("the glossary holds the same entries in every language", { skip: pendingTranslations }, () => {
      const english = glossaryEntries(SOURCE_LOCALE);
      const absent = new Map<string, string[]>();
      const orphaned = new Map<string, string[]>();
      for (const locale of targetLocales) {
        const held = glossaryEntries(locale);
        for (const entry of english.keys()) {
          if (!held.has(entry))
            absent.set(entry, [...(absent.get(entry) ?? []), locale]);
        }
        for (const entry of held.keys()) {
          if (!english.has(entry))
            orphaned.set(entry, [...(orphaned.get(entry) ?? []), locale]);
        }
      }
      // Reported per entry rather than per file: one entry missing everywhere
      // is one thing to fix, and 35 lines saying so buries the next one.
      const say = (what: string, found: Map<string, string[]>) =>
        [...found]
          .sort()
          .map(([entry, locales]) => `${entry} ${what} ${locales.length} language(s)`);
      assert.deepStrictEqual(
        [...say("missing from", absent), ...say("only in", orphaned)],
        [],
      );
    });

    /**
     * A number an entry copied from the English is written the way its own
     * language groups thousands. The translator was told to leave numbers as
     * written, and 226 of them sat in 33 languages as "1,800", which a French,
     * German or Russian reader takes for one point eight. The writer regroups
     * them now (`localizedNumbers`), and this holds the tree to it, including
     * the entries written before it did.
     */
    test("a glossary entry groups its numbers the way its language does", () => {
      const english = glossaryEntries(SOURCE_LOCALE);
      const offenders: string[] = [];
      for (const locale of targetLocales) {
        for (const [entry, file] of glossaryEntries(locale)) {
          const source = english.get(entry);
          if (!source) continue;
          const text = fs.readFileSync(file, "utf8");
          if (localizedNumbers(text, fs.readFileSync(source, "utf8"), locale) !== text)
            offenders.push(`${locale}/${entry}`);
        }
      }
      assert.deepStrictEqual(offenders, []);
    });
  });
}
