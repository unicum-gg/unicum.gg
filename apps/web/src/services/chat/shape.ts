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

/** Most rows one columnar answer keeps, and the room it may take. */
const MAX_TABLE_ROWS = 400;
const MAX_TABLE_CHARS = 26_000;

/** Columns a columnar answer drops: ids, prices, labels for the page. Every
 * other column is a figure a question can be about. */
const TABLE_DROP = /^(tankId|slug|shortName|tag|role|isPremium|isReward|owned|moePercent|buyGold|buyCredits|researchXp|avgXp|accountId|clanId)$/;

/**
 * A columnar answer (one array per field, the same index being one row, as the
 * garage endpoints send) as a small CSV table: every row, the useful columns,
 * the rows never played dropped and the rest by battles, most first.
 *
 * Shortening each column to the first thirty items, as `compact` does any
 * other array, handed the model thirty vehicles of a garage of 281: asked for
 * the worst win rates it could only say it was missing the rest, and argued
 * with itself in the answer trying. One header line and one line per row cost
 * a fraction of the JSON for the same figures.
 */
function columnarTable(value: Record<string, unknown>): { table: string; rest: Record<string, unknown> } | null {
  const columns = Object.entries(value).filter(
    (entry): entry is [string, unknown[]] => Array.isArray(entry[1]),
  );
  const length = columns[0]?.[1].length ?? 0;
  if (columns.length < 3 || length <= MAX_ARRAY || columns.some(([, v]) => v.length !== length)) return null;
  const kept = columns.filter(([key]) => !TABLE_DROP.test(key));
  const battles = kept.find(([key]) => key === "battles")?.[1] as number[] | undefined;
  let rows = Array.from({ length }, (_, i) => i);
  if (battles) rows = rows.filter((i) => (battles[i] ?? 0) > 0).sort((a, b) => (battles[b] ?? 0) - (battles[a] ?? 0));
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "number") return String(Math.round(v * 1000) / 1000);
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const lines = [kept.map(([key]) => key).join(",")];
  for (const i of rows.slice(0, MAX_TABLE_ROWS)) lines.push(kept.map(([, v]) => cell(v[i])).join(","));
  if (rows.length > MAX_TABLE_ROWS) lines.push(`[${rows.length - MAX_TABLE_ROWS} more rows omitted]`);
  const rest: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) if (!Array.isArray(v)) rest[key] = v;
  return { table: lines.join("\n"), rest };
}

function compact(value: unknown, depth = 0): unknown {
  if (Array.isArray(value)) {
    const head = value.slice(0, MAX_ARRAY).map((v) => compact(v, depth + 1));
    return value.length > MAX_ARRAY
      ? [...head, `[${value.length - MAX_ARRAY} more items omitted]`]
      : head;
  }
  if (value && typeof value === "object") {
    const table = columnarTable(value as Record<string, unknown>);
    if (table) {
      return {
        table: table.table,
        ...(compact(table.rest, depth + 1) as Record<string, unknown>),
      };
    }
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
  // A table is already reduced to what a question needs, so it gets more room.
  const max = out.includes('"table":') ? MAX_TABLE_CHARS : MAX_CHARS;
  return out.length > max
    ? `${out.slice(0, max)}…[answer cut at ${max} of ${out.length} characters: ask a narrower question or a more specific endpoint]`
    : out;
}
