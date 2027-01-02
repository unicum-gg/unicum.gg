import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * **The armour views never call spaced armour a "screen".** The word is what
 * English players say, but the translator's term sheet holds "screen" as the
 * thing a page is read on, so every language wrote a monitor into the readout:
 * "écran" in French, "Bildschirm" in German, "画面" in Japanese, beside a plate
 * of a tank. "Spaced armour" is the glossary's own title and the game's word.
 */
const FILES = [
  "components/tanks/detail/viewer/readout.json",
  "components/tanks/detail/viewer/legend.json",
];

const strings = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : value && typeof value === "object"
      ? Object.values(value).flatMap(strings)
      : [];

describe("armour view wording", () => {
  for (const file of FILES) {
    test(file, () => {
      const path = join(process.cwd(), "src/locales/en", file);
      for (const text of strings(JSON.parse(readFileSync(path, "utf8"))))
        assert.doesNotMatch(text, /\bscreens?\b/i, text);
    });
  }
});
