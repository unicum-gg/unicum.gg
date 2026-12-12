import type { Locale } from "@/lib/translations";
import { getDictionaries } from "@/lib/translations.server";

/**
 * Makes an API answer fit for a model to read.
 *
 * Truncating the raw JSON was measured to fail in a way that misleads: the
 * server statistics put the current player count AFTER a day-long series, so a
 * 34 KB answer cut at 12 KB lost exactly the figure asked for, and every model
 * benchmarked answered that it could not tell. So answers are reduced by
 * structure first (long arrays shortened, decorative fields dropped, known
 * heavy fields removed) and only then capped, and a cap says where it cut.
 */
const MAX_CHARS = 14_000;
const MAX_ARRAY = 30;
const MAX_STRING = 800;

/** Fields that only draw a page: colours, images, emblems. */
const DECORATIVE = /^(emblem|emblems|icon|image|images|avatar|color|clan_color|colour|banner|thumbnail|minimap|preview)$/i;

/** Per-endpoint reductions, by OpenAPI path. */
const DROP_BY_PATH: Record<string, readonly string[]> = {
  // The series and the weekday grid are what the page charts; the current,
  // peak, mean and per-cluster figures above them are what a question asks.
  "/{region}/server/stats": ["points", "rhythm"],
};

function compact(value: unknown, depth = 0): unknown {
  if (Array.isArray(value)) {
    const head = value.slice(0, MAX_ARRAY).map((v) => compact(v, depth + 1));
    return value.length > MAX_ARRAY
      ? [...head, `[${value.length - MAX_ARRAY} more items omitted]`]
      : head;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      if (DECORATIVE.test(key)) continue;
      if (v === null || v === undefined) continue;
      out[key] = compact(v, depth + 1);
    }
    return out;
  }
  if (typeof value === "string" && value.length > MAX_STRING) {
    return `${value.slice(0, MAX_STRING)}…`;
  }
  return value;
}

/** Item keys in a loadouts answer, named as the reader's game client names
 * them (the catalogue merges English under every language). */
async function nameLoadoutItems(json: unknown, locale: Locale): Promise<unknown> {
  const dictionaries = await getDictionaries(locale);
  const names = (dictionaries["game/equipment"] ?? {}) as Record<string, unknown>;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      const out: Record<string, unknown> = {};
      for (const [key, inner] of Object.entries(v)) {
        out[key] = walk(inner);
        if (key === "key" && typeof inner === "string" && typeof names[inner] === "string") {
          out.name = names[inner];
        }
      }
      return out;
    }
    return v;
  };
  return walk(json);
}

export async function shapeToolOutput(path: string, text: string, locale: Locale): Promise<string> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return text.slice(0, MAX_CHARS);
  }
  if (json && typeof json === "object" && !Array.isArray(json)) {
    for (const key of DROP_BY_PATH[path] ?? []) {
      delete (json as Record<string, unknown>)[key];
    }
  }
  if (path === "/{region}/tanks/{slug}/loadouts") {
    json = await nameLoadoutItems(json, locale);
  }
  const out = JSON.stringify(compact(json));
  return out.length > MAX_CHARS
    ? `${out.slice(0, MAX_CHARS)}…[answer cut at ${MAX_CHARS} of ${out.length} characters: ask a narrower question or a more specific endpoint]`
    : out;
}
