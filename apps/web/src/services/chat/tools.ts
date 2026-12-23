import { jsonSchema, tool, type ToolSet } from "ai";
import type { Locale } from "@/lib/translations";
import { chatWebTools } from "@unicum.gg/core/chat/web";
import { markdownPath } from "@/lib/markdown-url";
import { TOOL_DEFS, buildApiPath } from "@/services/mcp/tools";
import { askTools } from "./ask";
import { shapeToolOutput } from "./shape";
import { siteIndex } from "./site-index";
import { apiToolInputSchema } from "./tool-input";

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

/**
 * A tool call that failed, with a reason of our own writing: the model reads
 * it, and so does the saved conversation, where a generic text had replaced
 * every one. Three calls of an answer of 2026-12-23 failed while the site was
 * stalling, and nothing on record said whether they timed out or were refused.
 */
export class ChatToolError extends Error {}

/** How long one tool call may take before the model is told it failed. */
const TOOL_TIMEOUT_MS = 20_000;

/**
 * A request bounded by the timeout and by the answer's own abort signal, so a
 * tool stops with the answer it serves. A request that never answered is
 * thrown with `failure` leading the reason, for the model to read as an error.
 */
async function fetchOrThrow(url: string, signal: AbortSignal | undefined, failure: string): Promise<Response> {
  const timeout = AbortSignal.timeout(TOOL_TIMEOUT_MS);
  try {
    return await fetch(url, { cache: "no-store", signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (err) {
    throw new Error(`${failure} (${err instanceof Error ? err.message : String(err)}).`);
  }
}

/** Every tool path that names one player, whose account a call refreshes. */
const PLAYER_PATH = "/{region}/players/{nickname}";

/**
 * Asks for a fresh read of the player a tool call named, as their page does on
 * each view, once per player per answer and without waiting for it.
 *
 * The page queues that read and the chat read the same rows without it, so an
 * account looked up only through the chat kept whatever the background sweep
 * had last stored: an answer of 2026-12-21 gave a player's last battle as the
 * 19th while they had played on the 20th and the 21st. The answer itself is
 * still written from the rows as they are (the read takes seconds to land), so
 * this is what makes the next question right, and the prompt has the model say
 * how old the figures are.
 */
function refreshPlayers() {
  const queued = new Set<string>();
  return (path: string, args: Record<string, unknown>) => {
    if (path !== PLAYER_PATH && !path.startsWith(`${PLAYER_PATH}/`)) return;
    const { region, nickname } = args;
    if (typeof region !== "string" || typeof nickname !== "string") return;
    const key = `${region.toLowerCase()} ${nickname.toLowerCase()}`;
    if (queued.has(key)) return;
    queued.add(key);
    void fetch(`${apiBase()}${buildApiPath(`${PLAYER_PATH}/enqueue`, { region, nickname })}`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(TOOL_TIMEOUT_MS),
    }).catch(() => undefined);
  };
}

/** What a call identical to an earlier one of the same answer returns. */
const REPEATED_CALL =
  "Same call, same arguments as one already made in this answer: its result is above. Read it there instead of calling again.";

/** Arguments as a key, the same whatever order their fields came in. */
function argsKey(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(argsKey).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined);
    entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${argsKey(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/**
 * Runs each distinct call once per answer. A model was seen asking for the
 * same garage twice and the same day twice in one answer: each result is
 * re-sent with every later step, so the repeat doubled what the answer read
 * for nothing (188,000 input tokens for one question). A repeat is told where
 * its result already is; a call that failed is forgotten, so it can be tried
 * again.
 */
function oncePerAnswer() {
  const calls = new Map<string, Promise<unknown>>();
  return <A, O>(name: string, run: (args: A, options: O) => Promise<string>) =>
    async (args: A, options: O): Promise<string> => {
      const key = `${name} ${argsKey(args)}`;
      const earlier = calls.get(key);
      if (earlier) {
        // Still running (the same call twice in one step): wait for it, so a
        // failure reaches both rather than a repeat pointing at nothing.
        await earlier;
        return REPEATED_CALL;
      }
      const call = run(args, options);
      calls.set(key, call);
      try {
        return await call;
      } catch (err) {
        calls.delete(key);
        throw err instanceof ChatToolError ? err : new ChatToolError(err instanceof Error ? err.message : String(err));
      }
    };
}

/**
 * The chat's tools, bound to the reader's language (some answers carry game
 * keys the catalogue names in it, see `shapeToolOutput`). Built for one
 * answer, since that is the span `oncePerAnswer` remembers calls over.
 */
export function chatTools(locale: Locale, opts: { web: boolean }): ToolSet {
  const tools: ToolSet = {};
  const once = oncePerAnswer();
  const refresh = refreshPlayers();
  for (const path of CHAT_TOOL_PATHS) {
    const def = TOOL_DEFS.find((d) => d.path === path);
    // A path the spec no longer documents is skipped rather than fatal, so a
    // renamed endpoint costs one tool instead of the whole chat.
    if (!def) {
      console.warn(`[chat] tool path ${path} is not in the OpenAPI spec`);
      continue;
    }
    const description = [def.description, def.details].filter(Boolean).join(". ").slice(0, 900);
    // A board is ranked, so its rows are numbered from the offset asked for.
    const ranked = path.endsWith("/top");
    tools[def.name] = tool({
      description,
      inputSchema: apiToolInputSchema(def.inputSchema),
      // A failure is thrown rather than returned: the SDK hands it to the
      // model as an error, not as a result to read figures from, and the page
      // marks the call as failed.
      execute: once(def.name, async (args: Record<string, unknown>, { abortSignal }: { abortSignal?: AbortSignal }) => {
        const res = await fetchOrThrow(
          `${apiBase()}${buildApiPath(path, args)}`,
          abortSignal,
          "The call failed. Say the data could not be read rather than guessing",
        );
        const text = await res.text();
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
        refresh(path, args);
        return shapeToolOutput(path, text, locale, ranked ? { rankFrom: Number(args.offset ?? 0) + 1 } : {});
      }),
    });
  }
  Object.assign(tools, siteTools(once), askTools());
  // Claude's own web tools, run by its provider: only on the paid models,
  // whose usage pays for each search.
  if (opts.web) Object.assign(tools, chatWebTools());
  return tools;
}

/** Longest Markdown chunk one `read_page` call returns. */
const PAGE_CHUNK = 15_000;

/** Where the site itself answers: the same process, like the API tools. */
function siteBase(): string {
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

/** A page the reader-facing site serves, as its path and its query, or null.
 * Only paths: no host, no scheme, nothing that climbs, and none of the API or
 * build internals, so the model can read pages and nothing else through this.
 *
 * The query is kept because the Markdown twin renders the page at the query
 * it is asked at: `?page=2` is page two of a board. Dropping it in silence
 * served page one under the address of another one, and a model that asked
 * for the catalogue `?mode=skirmish` read the whole catalogue as if it were
 * filtered to skirmishes. */
function sitePage(raw: unknown): { path: string; search: string } | null {
  if (typeof raw !== "string") return null;
  const address = raw.trim().replace(/^https?:\/\/[^/]+/i, "").split("#")[0];
  const at = address.indexOf("?");
  const path = at === -1 ? address : address.slice(0, at);
  const search = at === -1 ? "" : new URLSearchParams(address.slice(at + 1)).toString();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) return null;
  if (/^\/(api|_next)(\/|$)/.test(path)) return null;
  return { path: path.replace(/\.md$/, ""), search: search ? `?${search}` : "" };
}

/**
 * The whole site beside the API: its page index (`siteIndex`) and any page as
 * the Markdown it already serves at `<path>.md`. The API answers figures; the pages
 * also hold what it does not (guides, explanations, page copy, everything a
 * reader sees), so between the two the assistant can answer from anything the
 * site shows.
 */
function siteTools(once: ReturnType<typeof oncePerAnswer>): ToolSet {
  return {
    site_index: tool({
      description:
        "Every page of unicum.gg, as path patterns. Read it to find which page holds something the API tools do not answer, and before linking or reading any page whose path you have not seen in a result.",
      inputSchema: jsonSchema<Record<string, never>>({ type: "object", properties: {} }),
      execute: async () => siteIndex(),
    }),
    read_page: tool({
      description:
        "Read any page of unicum.gg as Markdown, by its path (\"/eu/tanks/is-7\", \"/glossary/wn8\", \"/eu/players/Straik\"). Use it for what the API tools do not return: explanations, guides, page content. Take the path from site_index or from a link in a page or result already read, never build one by guessing. A query string is passed on and the page is read as the server renders it there (\"/eu/players?page=3\" is page three of the board); a filter the page applies in the browser does not change what is read, so judge a page by its content, never by the query you sent. Long pages come in chunks: call again with the given offset to read on.",
      inputSchema: jsonSchema<{ path: string; offset?: number }>({
        type: "object",
        properties: {
          path: { type: "string", description: "Site path, starting with /, with its query string if any." },
          offset: { type: "number", description: "Character offset to read from, for the next chunk." },
        },
        required: ["path"],
      }),
      execute: once("read_page", async ({ path: raw, offset }: { path: string; offset?: number }, { abortSignal }: { abortSignal?: AbortSignal }) => {
        const page = sitePage(raw);
        if (!page) throw new Error("Only paths of unicum.gg pages can be read, starting with /.");
        const res = await fetchOrThrow(
          `${siteBase()}${markdownPath(page.path)}${page.search}`,
          abortSignal,
          "The page could not be read",
        );
        if (!res.ok) {
          throw new Error(
            `HTTP ${res.status}: no page at ${page.path}${page.search}. Do not guess another path: take one from site_index or from a link already read.`,
          );
        }
        const text = await res.text();
        const from = Math.max(0, Math.floor(offset ?? 0));
        const chunk = text.slice(from, from + PAGE_CHUNK);
        const more = from + PAGE_CHUNK < text.length;
        return more
          ? `${chunk}\n\n[page continues: ${text.length - from - PAGE_CHUNK} more characters, call read_page with offset ${from + PAGE_CHUNK}]`
          : chunk;
      }),
    }),
  };
}
