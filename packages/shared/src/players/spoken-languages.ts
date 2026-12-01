import { SPOKEN_LANGUAGE_CODES } from "../wot/language-flags";

/**
 * How many languages a player may add to the ones we infer. One for now. The
 * storage, the API and the merge all carry a list, so raising this is the whole
 * change if it ever moves.
 */
export const MAX_SPOKEN_LANGUAGES = 1;

/**
 * A request's spoken languages, validated: an array of known codes, at most
 * `MAX_SPOKEN_LANGUAGES`, without repeats. Null for anything else, so a caller
 * answers 400 rather than storing a code no flag or board knows.
 */
export function parseSpokenLanguages(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  const codes = input.map((v) => (typeof v === "string" ? v.toLowerCase() : ""));
  if (codes.some((c) => !SPOKEN_LANGUAGE_CODES.includes(c))) return null;
  const unique = [...new Set(codes)];
  return unique.length <= MAX_SPOKEN_LANGUAGES ? unique : null;
}

/**
 * The inferred languages with the player's own added, inferred first, each
 * code once. What every surface that names a player's languages shows, so the
 * profile, the boards and the recruitment pages cannot disagree.
 */
export function withSpokenLanguages(
  inferred: string[],
  spoken: readonly string[] | undefined,
): string[] {
  if (!spoken || spoken.length === 0) return inferred;
  return [...new Set([...inferred, ...spoken])];
}
