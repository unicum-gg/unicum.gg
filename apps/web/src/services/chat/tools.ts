import { jsonSchema, tool, type JSONSchema7, type ToolSet } from "ai";
import type { Locale } from "@/lib/translations";
import { chatWebTools } from "@unicum.gg/core/chat/web";
import { markdownPath } from "@/lib/markdown-url";
import { TOOL_DEFS, buildApiPath } from "@/services/mcp/tools";
import { shapeToolOutput } from "./shape";

/**
 * The public API endpoints the chat's model may call, by OpenAPI path.
 *
 * A selection rather than the MCP server's whole list, for two measured
 * reasons: every tool schema is re-sent on each step, so 160 of them cost tens
 * of thousands of input tokens per question; and a model choosing among 160
 * picks worse. Excluded on purpose: the list endpoints whose payloads run to a
 * megabyte (`/tanks`, `/calendar`), the per-session ones (`.../me`, `mine`),
 * which would answer for nobody since the call carries no session, and the
 * image and streaming routes.
 */
const CHAT_TOOL_PATHS: readonly string[] = [
  "/{region}/players/search",
  "/{region}/players/{nickname}",
  "/{region}/players/{nickname}/tanks",
  "/{region}/players/{nickname}/tanks/{slug}",
  "/{region}/players/{nickname}/period",
  "/{region}/players/{nickname}/clan",
  "/{region}/players/top",
  "/{region}/players/compare",
  "/{region}/clans/search",
  "/{region}/clans/{tag}",
  "/{region}/clans/{tag}/stronghold",
  "/{region}/clans/{tag}/period",
  "/{region}/clans/top",
  "/{region}/clans/compare",
  "/{region}/tanks/search",
  "/{region}/tanks/{slug}",
  "/{region}/tanks/{slug}/specifications",
  "/{region}/tanks/{slug}/loadouts",
  "/{region}/tanks/{slug}/history",
  "/{region}/tanks/compare",
  "/{region}/maps/search",
  "/{region}/maps/{slug}",
  "/{region}/server/stats",
  "/glossary/search",
  "/glossary/{slug}",
];

/** Where the tools read from: this process's own API, like the MCP server. */
function apiBase(): string {
  return `http://localhost:${process.env.PORT ?? 3000}/api`;
}

/** How long one tool call may take before the model is told it failed. */
const TOOL_TIMEOUT_MS = 20_000;

/**
 * The chat's tools, bound to the reader's language (some answers carry game
 * keys the catalogue names in it, see `shapeToolOutput`).
 */
export function chatTools(locale: Locale, opts: { web: boolean }): ToolSet {
  const tools: ToolSet = {};
  for (const path of CHAT_TOOL_PATHS) {
    const def = TOOL_DEFS.find((d) => d.path === path);
    // A path the spec no longer documents is skipped rather than fatal, so a
    // renamed endpoint costs one tool instead of the whole chat.
    if (!def) {
      console.warn(`[chat] tool path ${path} is not in the OpenAPI spec`);
      continue;
    }
    const description = [def.description, def.details].filter(Boolean).join(". ").slice(0, 900);
    const known = Object.keys((def.inputSchema as JSONSchema7).properties ?? {});
    tools[def.name] = tool({
      description,
      inputSchema: jsonSchema<Record<string, unknown>>(def.inputSchema as JSONSchema7),
      execute: async (args) => {
        // An argument the endpoint does not take, or a value it does not
        // accept, is ignored by the API in silence, and the model then reads
        // an unfiltered answer as a filtered one (`languages: ["fi"]`, a
        // "true"/"false" flag handed a list of codes, returned the whole
        // board). So nothing is read until every argument fits the schema.
        const unknown = Object.keys(args ?? {}).filter((key) => !known.includes(key));
        if (unknown.length) {
          return `Unknown parameter(s): ${unknown.join(", ")}. Nothing was read. This tool takes: ${known.join(", ")}.`;
        }
        const invalid = invalidArguments(def.inputSchema.properties, args ?? {});
        if (invalid.length) return `${invalid.join(" ")} Nothing was read.`;
        const apiPath = buildApiPath(path, args ?? {});
        try {
          const res = await fetch(`${apiBase()}${apiPath}`, {
            cache: "no-store",
            signal: AbortSignal.timeout(TOOL_TIMEOUT_MS),
          });
          const text = await res.text();
          if (!res.ok) return `HTTP ${res.status}: ${text.slice(0, 300)}`;
          return await shapeToolOutput(path, text, locale);
        } catch (err) {
          return `The call failed (${err instanceof Error ? err.message : String(err)}). Say the data could not be read rather than guessing.`;
        }
      },
    });
  }
  Object.assign(tools, siteTools());
  // Claude's own web tools, run by its provider: only on the paid models,
  // whose usage pays for each search.
  if (opts.web) Object.assign(tools, chatWebTools());
  return tools;
}

type ParamSchema = { type?: string; enum?: unknown[]; minimum?: number };

/** One sentence per argument whose value the parameter's schema refuses. */
function invalidArguments(properties: Record<string, unknown>, args: Record<string, unknown>): string[] {
  const problems: string[] = [];
  for (const [key, value] of Object.entries(args)) {
    if (value == null) continue;
    const schema = (properties[key] ?? {}) as ParamSchema;
    const text = String(value);
    if (schema.enum && !schema.enum.map(String).includes(text)) {
      problems.push(`\`${key}\` takes one of ${schema.enum.map((v) => JSON.stringify(String(v))).join(", ")}, not ${JSON.stringify(value)}.`);
      continue;
    }
    if (schema.type === "integer" || schema.type === "number") {
      const n = Number(text);
      const integer = schema.type === "integer";
      if (!Number.isFinite(n) || (integer && !Number.isInteger(n))) {
        problems.push(`\`${key}\` takes ${integer ? "an integer" : "a number"}, not ${JSON.stringify(value)}.`);
      } else if (schema.minimum != null && n < schema.minimum) {
        problems.push(`\`${key}\` is at least ${schema.minimum}.`);
      }
    } else if (typeof value === "object") {
      problems.push(`\`${key}\` takes a single value, not ${JSON.stringify(value)}.`);
    }
  }
  return problems;
}

/** Longest Markdown chunk one `read_page` call returns. */
const PAGE_CHUNK = 15_000;

/** Where the site itself answers: the same process, like the API tools. */
function siteBase(): string {
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

/** A path the reader-facing site serves, or null. Only paths: no host, no
 * scheme, nothing that climbs, and none of the API or build internals, so the
 * model can read pages and nothing else through this. */
function sitePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.trim().replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) return null;
  if (/^\/(api|_next)(\/|$)/.test(path)) return null;
  return path.replace(/\.md$/, "");
}

/**
 * The whole site beside the API: its index (`llms.txt`) and any page as the
 * Markdown it already serves at `<path>.md`. The API answers figures; the pages
 * also hold what it does not (guides, explanations, page copy, everything a
 * reader sees), so between the two the assistant can answer from anything the
 * site shows.
 */
function siteTools(): ToolSet {
  return {
    site_index: tool({
      description:
        "The site's index (llms.txt): every section of unicum.gg and what it covers, with page paths. Read it to find which page holds something the API tools do not answer.",
      inputSchema: jsonSchema<Record<string, never>>({ type: "object", properties: {} }),
      execute: async () => {
        try {
          const res = await fetch(`${siteBase()}/llms.txt`, {
            cache: "no-store",
            signal: AbortSignal.timeout(TOOL_TIMEOUT_MS),
          });
          return res.ok ? await res.text() : `HTTP ${res.status}`;
        } catch (err) {
          return `The index could not be read (${err instanceof Error ? err.message : String(err)}).`;
        }
      },
    }),
    read_page: tool({
      description:
        "Read any page of unicum.gg as Markdown, by its path (\"/eu/tanks/is-7\", \"/glossary/wn8\", \"/eu/players/Straik\"). Use it for what the API tools do not return: explanations, guides, page content. Long pages come in chunks: call again with the given offset to read on.",
      inputSchema: jsonSchema<{ path: string; offset?: number }>({
        type: "object",
        properties: {
          path: { type: "string", description: "Site path, starting with /." },
          offset: { type: "number", description: "Character offset to read from, for the next chunk." },
        },
        required: ["path"],
      }),
      execute: async ({ path: raw, offset }) => {
        const path = sitePath(raw);
        if (!path) return "Only paths of unicum.gg pages can be read, starting with /.";
        try {
          const res = await fetch(`${siteBase()}${markdownPath(path)}`, {
            cache: "no-store",
            signal: AbortSignal.timeout(TOOL_TIMEOUT_MS),
          });
          if (!res.ok) return `HTTP ${res.status}: no page at ${path}.`;
          const text = await res.text();
          const from = Math.max(0, Math.floor(offset ?? 0));
          const chunk = text.slice(from, from + PAGE_CHUNK);
          const more = from + PAGE_CHUNK < text.length;
          return more
            ? `${chunk}\n\n[page continues: ${text.length - from - PAGE_CHUNK} more characters, call read_page with offset ${from + PAGE_CHUNK}]`
            : chunk;
        } catch (err) {
          return `The page could not be read (${err instanceof Error ? err.message : String(err)}).`;
        }
      },
    }),
  };
}
