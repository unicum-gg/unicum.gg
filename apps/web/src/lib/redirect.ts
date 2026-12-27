import { redirect } from "next/navigation";
import { localizePath } from "@/lib/translations";

/**
 * Percent-encode what a `Location` header cannot carry.
 *
 * A header value is ISO-8859-1, and Node refuses anything outside it outright
 * (`ERR_INVALID_CHAR`), which reaches the reader as a 500. `segment()` in
 * `constants/routes` escapes only the brackets, on the correct reasoning that
 * every other character a nickname may hold travels fine in a URL: a browser
 * encodes an `href` itself, and a canonical or a sitemap entry is read as text.
 * A redirect is the one place that is not true, so the encoding belongs here
 * and not there, where it would rewrite millions of published URLs to their
 * equivalent escaped form for nothing.
 *
 * Only the characters that cannot travel, so the brackets `segment()` has
 * already turned into `%5B` are left alone rather than escaped again into
 * `%255B`, which is what `encodeURI` would have done to them.
 *
 * It also encodes the control characters, which is the narrower reason to have
 * it: a newline inside a nickname would otherwise end the header and begin
 * whatever followed it.
 */
function headerSafe(path: string): string {
  return path.replace(/[^ -~]/gu, (c) => encodeURIComponent(c));
}

/**
 * Send the reader to one of our paths, in their language.
 *
 * **Use this rather than `redirect(localizePath(...))` wherever the path
 * carries a name somebody else chose**, which is every player nickname and
 * every clan tag. The canonical-nickname redirect answered 500 to anybody whose
 * name holds a character outside Latin-1 (Cyrillic and CJK, which on this site
 * is a great many readers) for as long as it existed, and nothing said so: the
 * error names the header and no route.
 *
 * Safe on a path that needs no encoding, so there is no judgement to make at
 * the call site. Returns `never`, as `redirect` does.
 */
export function redirectLocalized(path: string, locale: string): never {
  redirect(headerSafe(localizePath(path, locale)));
}
