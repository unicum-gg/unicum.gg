import { calendarTitle } from "@unicum.gg/shared";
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
const MAX_TABLE_CHARS = 32_000;

/** Columns a table drops: ids, prices, labels for the page. Every other
 * column is a figure a question can be about, or (`slug`) what a link to the
 * row is built from: without it the model guessed vehicle slugs from their
 * names, and `/tanks/fv4025-contriver` (the page is `/tanks/contriver`) was
 * one of the links it gave. */
const TABLE_DROP = /^(tankId|shortName|isPremium|isReward|owned|moePercent|buyGold|buyCredits|researchXp|avgXp|accountId|clanId|account_id|clan_id)$/;

/** Columns a garage drops besides: a vehicle's `tag` is the client's internal
 * name (`A14_T30`) and its `role` the client's key for it. Elsewhere a `tag`
 * is a clan's, which a reader reads and a link is built from, and a `role` a
 * crew seat or a rank in a clan: a clan board read as a table had lost its
 * tags, and a vehicle's crew skills their seats. */
const VEHICLE_DROP = /^(tag|role)$/;

/** A table cell: numbers rounded to what a reader would quote (a rating to
 * the unit, a rate to three decimals), lists joined, text quoted when it
 * holds the separator. */
function cell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 1000) / 1000);
  if (Array.isArray(v)) return v.map(cell).join("|");
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** The lines of a CSV table, cut at the row where it would pass the room it
 * may take, with the count of rows left out. */
function csv(columns: [string, unknown[]][], rows: number[], omittedHint: string): string {
  const lines = [columns.map(([key]) => key).join(",")];
  let size = lines[0].length;
  let shown = 0;
  for (const i of rows.slice(0, MAX_TABLE_ROWS)) {
    const line = columns.map(([, v]) => cell(v[i])).join(",");
    if (size + line.length + 1 > MAX_TABLE_CHARS) break;
    lines.push(line);
    size += line.length + 1;
    shown += 1;
  }
  if (rows.length > shown) lines.push(`[${rows.length - shown} more rows omitted${omittedHint}]`);
  return lines.join("\n");
}

/** Where a table's rows are numbered from, for the boards: the rank of the
 * first row is the offset it was asked from, plus one. */
export type TableContext = { rankFrom?: number };

/**
 * A record with its object fields spread into prefixed fields, at every
 * depth: `{ lifetime: { wn8 } }` becomes `{ lifetime_wn8 }`. Left whole, such
 * a field was written into its cell as escaped JSON at full precision, and a
 * profile's 91-day rating history took 24,000 characters that way, more than
 * half the answer, pushing what came after it past the cut.
 */
function flattenRecord(record: Record<string, unknown>, prefix = "", out: Record<string, unknown> = {}): Record<string, unknown> {
  for (const [key, v] of Object.entries(record)) {
    if (DECORATIVE.test(key) || (prefix && TABLE_DROP.test(key))) continue;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      flattenRecord(v as Record<string, unknown>, `${prefix}${key}_`, out);
    } else {
      out[`${prefix}${key}`] = v;
    }
  }
  return out;
}

/**
 * A list of records (one object per row, as the leaderboards and searches
 * send) as a CSV table, every row it has room for, in the order given.
 *
 * Shortening it to thirty records, as `compact` does any other array, handed
 * the model the top thirty of a 316-player language board: to place one
 * player it had to page through the rest with `offset`, four calls where one
 * had already read the whole board. Columns that say nothing per row are
 * taken out: a value every row shares is said once beside the table, and a
 * column repeating another one (the boards send `rating` beside the metric's
 * own column) is dropped.
 */
function recordTable(
  value: unknown[],
  context: TableContext,
): { table: string; shared: Record<string, unknown> } | null {
  if (value.length <= MAX_ARRAY) return null;
  if (!value.every((v) => v && typeof v === "object" && !Array.isArray(v))) return null;
  const records = (value as Record<string, unknown>[]).map((r) => flattenRecord(r));
  const keys = [...new Set(records.flatMap((r) => Object.keys(r)))].filter(
    (key) => !DECORATIVE.test(key) && !TABLE_DROP.test(key),
  );
  const shared: Record<string, unknown> = {};
  const columns: [string, unknown[]][] = [];
  for (const key of keys) {
    const values = records.map((r) => r[key]);
    if (values.every((v) => v === null || v === undefined)) continue;
    const first = JSON.stringify(values[0]);
    if (values.every((v) => JSON.stringify(v) === first)) {
      if (values[0] !== undefined && values[0] !== null) shared[key] = values[0];
      continue;
    }
    if (columns.some(([, other]) => other.every((v, i) => v === values[i]))) continue;
    columns.push([key, values]);
  }
  const rows = records.map((_, i) => i);
  if (context.rankFrom !== undefined) {
    columns.unshift(["rank", rows.map((i) => (context.rankFrom ?? 1) + i)]);
  }
  const next = context.rankFrom !== undefined ? ": call again with a larger offset to read on" : "";
  return { table: csv(columns, rows, next), shared };
}

/** Whether a value is a group of columns aligned with a table of `length`
 * rows: an object holding nothing but arrays of that length. */
function isAlignedGroup(value: unknown, length: number): value is Record<string, unknown[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.values(value);
  return entries.length > 0 && entries.every((v) => Array.isArray(v) && v.length === length);
}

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
 *
 * A group of columns aligned with the rows (a windowed garage's `career` and
 * `markReach`, one value per vehicle) joins the table as prefixed columns
 * (`career_wn8`), sorted with the rows they belong to. Left to `compact`, each
 * group became a table of its own, with no vehicle name and sorted by its own
 * battles, so its rows matched no vehicle: asked for its best tanks over 30
 * days, a model gave one vehicle's 30-day WN8 as another's career figure.
 * A column empty on every row kept says nothing and is left out.
 */
function columnarTable(value: Record<string, unknown>): { table: string; rest: Record<string, unknown> } | null {
  const columns = Object.entries(value).filter(
    (entry): entry is [string, unknown[]] => Array.isArray(entry[1]),
  );
  const length = columns[0]?.[1].length ?? 0;
  if (columns.length < 3 || length <= MAX_ARRAY || columns.some(([, v]) => v.length !== length)) return null;
  const rest: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    if (Array.isArray(v)) continue;
    if (isAlignedGroup(v, length)) {
      for (const [inner, cells] of Object.entries(v)) {
        if (!TABLE_DROP.test(inner)) columns.push([`${key}_${inner}`, cells]);
      }
    } else {
      rest[key] = v;
    }
  }
  const named = columns.filter(([key]) => !TABLE_DROP.test(key) && !VEHICLE_DROP.test(key));
  const battles = named.find(([key]) => key === "battles")?.[1] as number[] | undefined;
  let rows = Array.from({ length }, (_, i) => i);
  if (battles) rows = rows.filter((i) => (battles[i] ?? 0) > 0).sort((a, b) => (battles[b] ?? 0) - (battles[a] ?? 0));
  const kept = named.filter(([, v]) => rows.some((i) => v[i] !== null && v[i] !== undefined));
  return { table: csv(kept, rows, ""), rest };
}

/** A language code as the API keys translations by (`en`, `fr`, `pt-br`). */
const LANGUAGE_KEY = /^[a-z]{2}(-[a-z]{2,4})?$/;

/**
 * Every translation map (`{ en, fr, de, ... }` of strings) replaced by the
 * text in the reader's language, English when there is none in theirs.
 *
 * Some answers carry a field in every language the source publishes: one
 * calendar entry held its title and description in eleven, which a table then
 * spread into twenty-two columns, so a 197-entry calendar filled the room a
 * table may take with its first rows alone.
 */
function localize(value: unknown, locale: Locale): unknown {
  if (Array.isArray(value)) return value.map((v) => localize(v, locale));
  if (!value || typeof value !== "object") return value;
  const entries = Object.entries(value);
  if (
    entries.length > 0 &&
    entries.every(([key, v]) => LANGUAGE_KEY.test(key) && typeof v === "string") &&
    "en" in value
  ) {
    return calendarTitle(value as Record<string, string>, locale, "");
  }
  return Object.fromEntries(entries.map(([key, v]) => [key, localize(v, locale)]));
}

/** An ISO date or timestamp, as the API writes them. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

/**
 * A list of records in chronological order, turned newest first.
 *
 * Every cut keeps the head of a list, and in a list sent oldest first the head
 * is the past: the calendar answers its whole record from March 2025 on, and
 * after the cut the model read March to June 2025 and said, on 2026-12-24, that
 * nothing was scheduled after June 2025. A list is judged chronological on the
 * first field every record dates, and only reversed when it runs oldest first.
 */
function newestFirst(value: unknown[]): unknown[] {
  if (value.length <= MAX_ARRAY) return value;
  const records = value.filter((v): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v));
  if (records.length !== value.length) return value;
  const key = Object.keys(records[0]).find((k) =>
    records.every((r) => typeof r[k] === "string" && ISO_DATE.test(r[k] as string)),
  );
  if (!key) return value;
  const dates = records.map((r) => r[key] as string);
  const ascending = dates.every((d, i) => i === 0 || dates[i - 1] <= d);
  return ascending && dates[0] < dates[dates.length - 1] ? [...value].reverse() : value;
}

function compact(value: unknown, context: TableContext, depth = 0): unknown {
  if (Array.isArray(value)) {
    value = newestFirst(value);
  }
  if (Array.isArray(value)) {
    const records = recordTable(value, context);
    if (records) {
      return Object.keys(records.shared).length
        ? { table: records.table, every_row: compact(records.shared, context, depth + 1) }
        : { table: records.table };
    }
    const head = value.slice(0, MAX_ARRAY).map((v) => compact(v, context, depth + 1));
    return value.length > MAX_ARRAY
      ? [...head, `[${value.length - MAX_ARRAY} more items omitted]`]
      : head;
  }
  if (value && typeof value === "object") {
    const table = columnarTable(value as Record<string, unknown>);
    if (table) {
      return {
        table: table.table,
        ...(compact(table.rest, context, depth + 1) as Record<string, unknown>),
      };
    }
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      if (DECORATIVE.test(key)) continue;
      if (v === null || v === undefined) continue;
      out[key] = compact(v, context, depth + 1);
    }
    return out;
  }
  if (typeof value === "string" && value.length > MAX_STRING) {
    return `${value.slice(0, MAX_STRING)}…`;
  }
  if (typeof value === "number") return roundFigure(value);
  return value;
}

/**
 * A figure outside a table, at the precision a reader would quote: from 100
 * up to the unit, below it to four decimals, which keeps a win rate's
 * fraction (0.5013) whole. The API sends ratings and money to the cent, and
 * models copied them as they came ("769,26" WN8, a value of "10 546,57 €").
 */
function roundFigure(v: number): number {
  return Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10_000) / 10_000;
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

export async function shapeToolOutput(
  path: string,
  text: string,
  locale: Locale,
  context: TableContext = {},
): Promise<string> {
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
  json = localize(json, locale);
  const out = JSON.stringify(compact(json, context));
  // A table is already reduced to what a question needs, so it gets more room.
  const max = out.includes('"table":') ? MAX_TABLE_CHARS + MAX_CHARS : MAX_CHARS;
  return out.length > max
    ? `${out.slice(0, max)}…[answer cut at ${max} of ${out.length} characters: ask a narrower question or a more specific endpoint]`
    : out;
}
