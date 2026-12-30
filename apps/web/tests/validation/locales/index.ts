import fs from "node:fs";
import path from "node:path";
import { DEFAULT_LOCALE, LOCALES } from "../../../src/lib/translations";
import { boundaryTests } from "./boundary";
import { articlesTests } from "./articles";
import { copyTests } from "./copy";
import { danglingTests } from "./dangling";
import { directiveTests } from "./directive";
import { glossaryTests } from "./glossary";
import { holesTests } from "./holes";
import { completenessTests } from "./completeness";
import { namingTests } from "./naming";
import { qualityTests } from "./quality";
import { scopeTests } from "./scopes";
import { structureTests } from "./structure";
import { usageTests } from "./usage";
import { vocabularyTests } from "./vocabulary";

export const LOCALES_DIR = path.join(__dirname, "../../../src/locales");
export const SRC_DIR = path.join(__dirname, "../../../src");
export const SOURCE_LOCALE = DEFAULT_LOCALE;

/** The languages this suite checks against English: every one but English. */
export const targetLocales = LOCALES.filter((l) => l !== SOURCE_LOCALE);

/**
 * Set by the code CI (`TRANSLATIONS_PENDING=1`) to leave out the checks that
 * only a translation run can satisfy: that every English file, key and
 * glossary entry exists in the other 35 languages.
 *
 * Those languages are written by `.github/workflows/translations.yml` AFTER a
 * change lands on main, so a commit adding an English string is incomplete by
 * design until that run's own commit follows it. Held to completeness there,
 * every such commit would go red and the red would teach everyone to ignore
 * the job. The checks are not dropped: the translations workflow runs this
 * suite without the flag on the tree it has just written, which is the one
 * place completeness can be judged. Everything else in the suite still runs.
 */
export const pendingTranslations: string | false =
  process.env.TRANSLATIONS_PENDING === "1" &&
  "translations are written by the translations workflow on main";

/** The per-locale modules the bundler reads. Generated, not authored, so the
 * folder is not a locale and every check has to skip it. */
export const GENERATED_DIR = "generated";

export function jsonFiles(dir: string, base = ""): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const relative = path.join(base, entry);
    if (fs.statSync(full).isDirectory()) out.push(...jsonFiles(full, relative));
    else if (entry.endsWith(".json")) out.push(relative);
  }
  return out.sort();
}

/** Every leaf key, dotted. */
export function keysOf(value: Record<string, unknown>, prefix = ""): string[] {
  const out: string[] = [];
  for (const [key, child] of Object.entries(value)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (typeof child === "object" && child !== null && !Array.isArray(child))
      out.push(...keysOf(child as Record<string, unknown>, full));
    else out.push(full);
  }
  return out;
}

/** The string at a dotted key, or nothing where the key is absent or is a group.
 * Beside `keysOf`, which is what produces the keys it reads. */
export function valueAt(
  source: Record<string, unknown>,
  key: string,
): string | undefined {
  let current: unknown = source;
  for (const segment of key.split(".")) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return typeof current === "string" ? current : undefined;
}

export function readLocale(locale: string, file: string) {
  return JSON.parse(
    fs.readFileSync(path.join(LOCALES_DIR, locale, file), "utf-8"),
  ) as Record<string, unknown>;
}

export function localesTests() {
  structureTests();
  completenessTests();
  namingTests();
  qualityTests();
  danglingTests();
  usageTests();
  scopeTests();
  boundaryTests();
  copyTests();
  holesTests();
  directiveTests();
  articlesTests();
  vocabularyTests();
  glossaryTests();
}
