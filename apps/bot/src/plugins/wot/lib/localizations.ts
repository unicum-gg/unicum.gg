import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Locale, type LocalizationMap } from "discord.js";
import { APP_IDENTITY } from "@unicum.gg/shared";

/**
 * The slash commands' descriptions in the reader's own language.
 *
 * Discord shows a command's `description_localizations` to every user whose
 * client is set to that language, in the command picker and in the option
 * hints, so a French server reads "Statistiques de joueur" where it used to
 * read English. The strings are the site's: `bot/commands.json` lives in the
 * web locale tree, written in English by hand and translated into the other
 * languages by the translations workflow like every other namespace, so the
 * bot gets the same 35 languages for free and never carries a copy.
 *
 * Read from disk once, when the commands are built. A language the workflow
 * has not written yet is simply absent from the map, and Discord falls back to
 * the English description.
 *
 * The command and option NAMES stay English on purpose: `/player` is what the
 * site, the bot page and members sharing a command write, and a name that
 * changes with the reader's client would split it.
 */

const LOCALES_DIR = fileURLToPath(
  new URL("../../../../../web/src/locales/", import.meta.url),
);
const NAMESPACE = path.join("bot", "commands.json");
/** Discord's ceiling on a description and on a choice name. */
const MAX_LENGTH = 100;

/**
 * Our locale folder for each language Discord offers. Discord has no Latvian,
 * Slovak, Bosnian and the rest, and splits Spanish and Chinese where we hold
 * one of each: ours is Castilian-neutral Spanish and Simplified Chinese.
 */
const DISCORD_LOCALES: Partial<Record<Locale, string>> = {
  [Locale.Bulgarian]: "bg",
  [Locale.ChineseCN]: "zh",
  [Locale.Croatian]: "hr",
  [Locale.Czech]: "cs",
  [Locale.Danish]: "da",
  [Locale.Dutch]: "nl",
  [Locale.Finnish]: "fi",
  [Locale.French]: "fr",
  [Locale.German]: "de",
  [Locale.Greek]: "el",
  [Locale.Hindi]: "hi",
  [Locale.Hungarian]: "hu",
  [Locale.Italian]: "it",
  [Locale.Japanese]: "ja",
  [Locale.Korean]: "ko",
  [Locale.Lithuanian]: "lt",
  [Locale.Norwegian]: "no",
  [Locale.Polish]: "pl",
  [Locale.PortugueseBR]: "pt",
  [Locale.Romanian]: "ro",
  [Locale.Russian]: "ru",
  [Locale.SpanishES]: "es",
  [Locale.SpanishLATAM]: "es",
  [Locale.Swedish]: "sv",
  [Locale.Thai]: "th",
  [Locale.Turkish]: "tr",
  [Locale.Ukrainian]: "uk",
  [Locale.Vietnamese]: "vi",
};

type Tree = { [key: string]: string | Tree };

function read(folder: string): Tree | null {
  try {
    return JSON.parse(
      fs.readFileSync(path.join(LOCALES_DIR, folder, NAMESPACE), "utf-8"),
    ) as Tree;
  } catch {
    return null;
  }
}

const SOURCE = read("en") ?? {};
const TRANSLATED = new Map<string, Tree>();
for (const folder of new Set(Object.values(DISCORD_LOCALES))) {
  const tree = read(folder);
  if (tree) TRANSLATED.set(folder, tree);
}

function lookup(tree: Tree, key: string): string | undefined {
  let node: string | Tree | undefined = tree;
  for (const part of key.split(".")) {
    if (typeof node !== "object") return undefined;
    node = node[part];
  }
  return typeof node === "string" ? node : undefined;
}

type Vars = Record<string, string>;

function fill(text: string, vars: Vars): string {
  const filled = text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? vars[name] : match,
  );
  return filled.slice(0, MAX_LENGTH);
}

const withApp = (vars: Vars): Vars => ({ app: APP_IDENTITY.NAME, ...vars });

/** The English string, which is what Discord shows when no translation fits. */
export function en(key: string, vars: Vars = {}): string {
  const text = lookup(SOURCE, key);
  if (text === undefined)
    throw new Error(`[bot] missing English string ${key}`);
  return fill(text, withApp(vars));
}

/**
 * Every translation of `key` Discord can show, leaving out a language whose
 * file lacks it or still says the English (both mean "not translated yet").
 */
export function localized(key: string, vars: Vars = {}): LocalizationMap {
  const english = en(key, vars);
  const map: LocalizationMap = {};
  for (const [locale, folder] of Object.entries(DISCORD_LOCALES)) {
    const text = lookup(TRANSLATED.get(folder) ?? {}, key);
    if (!text) continue;
    const value = fill(text, withApp(vars));
    if (value !== english) map[locale as Locale] = value;
  }
  return map;
}
