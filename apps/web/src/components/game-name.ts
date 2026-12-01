import type { TranslateFunction } from "@onruntime/translations";
import {
  BATTLE_MODE_LABEL,
  BattleMode,
  BattleType,
  type LoadoutMode,
  TANK_MODE_VOCABULARY_KEY,
  resolveMapMode,
  type TankBattleMode,
} from "@unicum.gg/shared";
import { LOADOUT_MODE_NAME_KEY } from "@/components/tanks/detail/loadouts/mode-names";
import { PlayerMode } from "@/components/players/detail/modes";
import { ClanMode } from "@/components/clans/detail/tabs";
import { vehicleModeKey } from "@/lib/vehicle-mode-key";
import ONSLAUGHT_SEASONS_EN from "@/locales/en/game/onslaught-seasons.json";

/**
 * A battle type's name in the reader's language.
 *
 * A lookup with one value passed in, because one of the twelve names is built
 * from another: the night version of Onslaught is that mode after dark, so a
 * language that calls Onslaught something else has to call this one the same
 * thing plus its own word for night. English writes `{onslaught} Night`, French
 * moves it where French wants it, and a language that does not need the
 * reference simply never mentions the placeholder.
 *
 * Anything that renders a battle type goes through here rather than reading
 * `game/vocabulary` directly, so the two can never disagree.
 */
export function battleTypeName(
  type: string,
  tGame: TranslateFunction,
): string {
  return tGame(`battle-types.${type}`, {
    onslaught: tGame(`battle-types.${BattleType.Onslaught}`),
  });
}

/** The economy modes the vocabulary also names, keyed on their English name. */
const ECONOMY_MODE_BATTLE_TYPE: Record<string, BattleType> = {
  [BATTLE_MODE_LABEL[BattleMode.Frontline]]: BattleType.Frontline,
  [BATTLE_MODE_LABEL[BattleMode.SteelHunterSolo]]: BattleType.BattleRoyale,
  [BATTLE_MODE_LABEL[BattleMode.StoryMode]]: BattleType.StoryMode,
};

/**
 * An `economyModeKey` as the reader should see it: the game's own word where
 * the vocabulary has one, else the English name the game gives the mode, so a
 * mode nobody catalogued still arrives on the table under its name.
 */
export function economyModeName(mode: string, tGame: TranslateFunction): string {
  const loadout = LOADOUT_MODE_NAME_KEY[mode as LoadoutMode];
  if (loadout) return tGame(loadout);
  const type = ECONOMY_MODE_BATTLE_TYPE[mode];
  if (type) return battleTypeName(type, tGame);
  return mode.startsWith("type-") ? `#${mode.slice("type-".length)}` : mode;
}

/**
 * What the game calls a mode token, in the reader's language.
 *
 * A mode reaches the front under two spellings: the four the catalogue
 * surfaces (`standard`), and the client's own token the geometry keys carry
 * (`ctf`, `comp7`, `epic`). Only the first are map modes, the rest are battle
 * types, and asking `game/vocabulary` for a token it does not carry gets the
 * key back, which is how a French reader ended up reading "Enemy bases
 * (Standard)".
 *
 * `resolveMapMode` decides which of the two a token is, and it is the same
 * function the English label is built from in `@unicum.gg/shared`, so neither
 * end can drift from the other. Anything that renders a mode goes through here.
 */
export function mapModeName(token: string, tGame: TranslateFunction): string {
  const ref = resolveMapMode(token);
  if ("battleType" in ref) return battleTypeName(ref.battleType, tGame);
  if ("mode" in ref) return tGame(`map-modes.${ref.mode}`);
  return ref.raw;
}

/**
 * A map's name in the reader's language.
 *
 * Wargaming names every arena in every language the game ships in, and those
 * names are not translations of the English one: Monastery is "Abbaye" in
 * French and "Kloster" in German, Mines is "Копальні" in Ukrainian. They come
 * off the client's own catalogue (`scripts/generate-game-locales`), keyed by the
 * arena id rather than by the English name, so a map WG renames keeps its entry.
 *
 * `fallback` is the payload's own name, which is what a language no client
 * ships gets, and what an arena too new to be in the catalogue gets in every
 * language. Passing it means a missing entry reads as English rather than as a
 * raw arena id.
 */
export function mapName(
  arenaId: string,
  fallback: string,
  tMaps: TranslateFunction,
): string {
  const name = tMaps(arenaId);
  if (name !== arenaId) return name;
  // An event plays an existing map under an arena of its own, named after it
  // (`114_czech_fortrush_26` is Pilsen for Black Signal, `05_prohorovka_wt` for
  // Waffenträger) and catalogued nowhere the site reads, or only in English. The
  // map it is a version of is named in every language already, so each suffix is
  // dropped in turn until an id the catalogue knows: no rule to write when the
  // next event ships, and never a raw arena id on screen.
  for (let cut = arenaId.lastIndexOf("_"); cut > 0; cut = arenaId.lastIndexOf("_", cut - 1)) {
    const base = arenaId.slice(0, cut);
    const baseName = tMaps(base);
    if (baseName !== base) return baseName;
  }
  return fallback;
}

/**
 * A map's own blurb in the reader's language, from the same catalogue as its
 * name. Kept in a namespace of its own because it is twenty-five kilobytes of
 * prose against two of names: only the page that shows it pays for it.
 */
export function mapDescription(
  arenaId: string,
  fallback: string,
  tDescriptions: TranslateFunction,
): string {
  const description = tDescriptions(arenaId);
  return description === arenaId ? fallback : description;
}

/**
 * A vehicle statistic's name in the reader's language.
 *
 * Only the displayed text changes. The glossary anchors a row on its English
 * label, and so does the comparison grid's row matching, so both keep reading
 * `row.label` while this decides what a reader sees. `fallback` is that same
 * English label, which is what a row the client has no parameter for gets until
 * the translator writes it.
 */
export function tankParamName(
  key: string,
  fallback: string,
  tParams: TranslateFunction,
): string {
  const name = tParams(key);
  return name === key ? fallback : name;
}

/**
 * The crest a player wears for their best Onslaught season: the mode's name and
 * the rank they reached.
 *
 * A template rather than a concatenation, because the order is the language's:
 * "Offensive Légende" reads wrong in French where "Légende Offensive" does, and
 * the mode itself is already Wargaming's own word.
 */
export function onslaughtCrestName(
  tier: "legend" | "champion",
  tGame: TranslateFunction,
): string {
  return tGame("onslaught-tiers.crest", {
    mode: battleTypeName(BattleType.Onslaught, tGame),
    tier: tGame(`onslaught-tiers.${tier}`),
  });
}

/**
 * An Onslaught season's name in the reader's language.
 *
 * The client keys its seasons by the ordinal it releases them in, and ships the
 * whole year at once. Wargaming's event board serves a season's dates and never
 * its name, so this is the only place "Season of the Azure Phoenix" exists.
 * `fallback` is the English codename core resolved when it stamped the season,
 * which is what a season released after this catalogue was mirrored gets.
 */
export function seasonName(
  ordinal: string | null,
  fallback: string | null,
  tSeasons: TranslateFunction,
): string | null {
  if (!ordinal) return fallback;
  // The catalogue holds the CURRENT year only, and the ordinals restart every
  // year, so "third" read for a season of a finished year would name this
  // year's third season instead ("Jade Phoenix" for the Jade Dragon). The
  // English entry says which year the catalogue is about: when it is not the
  // season's own codename, no translation of that season exists and the
  // English codename is the honest answer.
  const english = (ONSLAUGHT_SEASONS_EN as Record<string, string>)[ordinal];
  if (fallback && english && english !== fallback) return fallback;
  const name = tSeasons(ordinal);
  return name === ordinal ? fallback : name;
}

/**
 * A clan rank in the reader's language.
 *
 * A membership carries both the stable `role` key and the `role_i18n`
 * Wargaming answered with, and only the first is usable: the second is whatever
 * language the clan was last READ in, which is ours, so it renders English on a
 * French page and on a Korean one alike. `game/clan-roles` holds Wargaming's own
 * word per language (`wgn/clans/glossary`, keyed by that same role), so a French
 * player reads "Officier du personnel" exactly as their own client says it.
 *
 * Falls back to the key made readable rather than to `role_i18n`: a rank
 * Wargaming adds before we next regenerate reads as "Combat officer", which is
 * the same English the payload would have given and costs no second source of
 * truth.
 */
export function clanRoleName(role: string, tRoles: TranslateFunction): string {
  if (!role) return "\u2014";
  const name = tRoles(role);
  if (name !== role) return name;
  return role.charAt(0).toUpperCase() + role.slice(1).replace(/_/g, " ");
}

/**
 * How many Marks of Excellence a gun carries, in the reader's language.
 *
 * The count and the word are catalogued together (`marks.1`, `marks.2`,
 * `marks.3`) rather than composed from a number and a noun, because the noun
 * has to agree with the number and the order is the language's: Japanese writes
 * "2マーク" with no space and Chinese "2星".
 *
 * Read through here rather than straight off the catalogue for the same reason
 * every other name on this page is: a bare "2 marks" written into a prose file
 * reads as a score rather than as the marks on a gun, and came back translated
 * as one in a third of the tree. `composeStatLabels` has the measurement.
 */
export function markCountName(bars: 1 | 2 | 3, tGame: TranslateFunction): string {
  return tGame(`marks.${bars}`);
}

/**
 * The Mark of Mastery a vehicle's record carries, in the reader's language.
 *
 * Keyed by the `mark_of_mastery` value Wargaming answers with (4 Ace, 3 1st, 2
 * 2nd, 1 3rd), which is what every caller already holds, against a catalogue
 * keyed by the badge's own name.
 */
export function masteryBadgeName(
  mastery: 1 | 2 | 3 | 4,
  tGame: TranslateFunction,
): string {
  const key = (["class3", "class2", "class1", "ace"] as const)[mastery - 1];
  return tGame(`mastery-badges.${key}`);
}

/**
 * What the game calls one of a VEHICLE's battle modes, in the reader's
 * language.
 *
 * The eleven modes Wargaming reports a vehicle's record in do not have a family
 * of their own in the catalogue, and deliberately: four of their names were
 * already catalogued under the family that needed them first (Skirmish under
 * the features, Advances and Grand Battles under the profile's mode tabs,
 * Random Battles under the clan modes), and a name the catalogue renders two
 * ways holds nothing to either rendering. So `TANK_MODE_VOCABULARY_KEY` says
 * where each one lives and this reads it there.
 *
 * Anything that renders one goes through here rather than guessing a path, for
 * the reason `battleTypeName` and `mapModeName` exist: a raw read of a key the
 * family does not carry answers with the key and silently falls back to
 * English.
 */
export function tankModeName(
  mode: TankBattleMode,
  tGame: TranslateFunction,
): string {
  return tGame(TANK_MODE_VOCABULARY_KEY[mode]);
}

/**
 * A profile mode tab's name in the reader's language.
 *
 * Maneuvers is read where the event is already catalogued (`battle-formats`)
 * rather than given a second entry under `player-modes`: a name rendered from
 * two cells holds nothing to either, and the event's boards already wear the
 * other one.
 */
export function playerModeName(mode: string, tGame: TranslateFunction): string {
  return mode === PlayerMode.Maneuvers
    ? tGame("battle-formats.maneuvers")
    : tGame(`player-modes.${mode}`);
}

/** A clan profile mode tab's name, Maneuvers read from `battle-formats` for
 * the reason `playerModeName` gives, and Onslaught from `player-modes`: it is a
 * mode players are ranked in, which the clan tab reads by clan. */
export function clanModeName(mode: string, tGame: TranslateFunction): string {
  return mode === ClanMode.Maneuvers
    ? tGame("battle-formats.maneuvers")
    : mode === ClanMode.Onslaught
      ? tGame("player-modes.onslaught")
      : tGame(`clan-modes.${mode}`);
}

/**
 * What the game calls one of a vehicle's two states, in the reader's language.
 *
 * These are Wargaming's own words, taken from the strings the client ships
 * (`MECHANIC_STATES`), so a French player reads what their own battle interface
 * says rather than a translation of our English. The word is passed in rather
 * than the mechanic because that is what every caller already holds, and it is
 * the one source both sides key off.
 *
 * **Never lowercased by a caller.** It used to be, inside a sentence, which is
 * a guess the moment the language is not English: German capitalises its nouns
 * and Greek drops its accents on the way down.
 */
export function vehicleModeName(
  word: string,
  tGame: TranslateFunction,
): string {
  const key = `vehicle-modes.${vehicleModeKey(word)}`;
  const name = tGame(key);
  return name === key ? word : name;
}
