import type { TranslateFunction } from "@onruntime/translations";
import { SPOKEN_LANGUAGE_CODES } from "@unicum.gg/shared";
import { languageDisplayName } from "@/lib/language-name";

/** Who a language board ranks, which decides the noun its name agrees with. */
export enum LanguagePeople {
  Players = "players",
  Clans = "clans",
}

/** The namespace `languagePeople` reads, for the caller's `getTranslation`. */
export const LANGUAGE_PEOPLE_NAMESPACE = "lib/language-people";

/**
 * "French players", "joueurs français", "francuscy gracze": a language board's
 * subject as a reader would say it, from `lib/language-people`.
 *
 * A heading used to be built around the language's NAME, which is what
 * `Intl.DisplayNames` gives ("français", "Deutsch", "polski"). English happens
 * to spell the name and the adjective alike, so "Top French players" read
 * fine, and every other language had to write its way around a noun: the
 * French board was headed "Meilleurs joueurs ayant français comme langue". The
 * adjective agrees with its noun, in number and in gender, and differently for
 * players and for clans in some languages (Polish has "francuscy gracze" and
 * "francuskie klany"), so each language carries both phrases whole rather than
 * an adjective to slot in.
 *
 * A code we hold no phrase for (a language no clan had declared when the list
 * was written) falls back to "{language}-speaking players" on its name.
 */
export function languagePeople(
  t: TranslateFunction,
  people: LanguagePeople,
  code: string,
  locale: string,
): string {
  return SPOKEN_LANGUAGE_CODES.includes(code)
    ? t(`${people}.${code}`)
    : t(`${people}.other`, { language: languageDisplayName(code, locale) });
}
