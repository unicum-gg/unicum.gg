import { notFound } from "next/navigation";

/**
 * Where the proxy sends a section the region does not serve.
 *
 * The gate itself lives in the proxy, because every page URL and every
 * `/api/<region>/...` URL already passes through it, and the only thing a
 * proxy can do to make Next render the site's own 404 is rewrite onto another
 * path. That path has to be one no route answers, and "a path that looks
 * unmatched" is not the same thing: the sentinel was appended to the section's
 * own URL first, so `/cn/players` became `/cn/players/__unserved`, which
 * `players/[nickname]` answers. The reader got a profile rendered for a player
 * of that name, querying a table the realm does not have.
 *
 * A dynamic segment accepts any string, so nothing built out of one is ever a
 * 404. A static segment is, because Next matches it before any dynamic
 * sibling, which is what makes this win over `[region]` in all 36 languages.
 *
 * It is not in `proxy-routes.generated.ts`: the generator drops a `__` segment
 * so the sitemap cannot publish a URL whose whole purpose is to 404.
 */
export default function UnservedSection(): never {
  notFound();
}
