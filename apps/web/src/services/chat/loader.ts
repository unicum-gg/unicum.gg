import { jsonSchema, NoSuchToolError, tool, type ToolCallRepairFunction, type ToolSet } from "ai";
import { CHAT_LOAD_TOOL } from "@unicum.gg/shared";

/** Most tools one call may switch on: each one's schema is re-sent with every
 * later step, so loading the whole catalogue at once would undo the point. */
const MAX_LOAD = 8;

/** A summary on one line, short enough for a catalogue of a hundred. */
function oneLine(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > 140 ? `${flat.slice(0, 137)}…` : flat;
}

/**
 * Every API endpoint the chat may call, without sending them all.
 *
 * The chat used to offer a hand-picked 25 of the API's endpoints and nothing
 * else, so a question about a player's battles, a tournament or the marks
 * board had no tool to answer it: on 2026-12-23 the assistant told a reader
 * that per-battle results are not published, while the site publishes them.
 * Declaring all of them is ~31,000 tokens of schemas re-sent on every step, five
 * times the core set, which the free quota and the supporters' credit would
 * pay on every question whether it needed them or not.
 *
 * So the whole catalogue rides in this tool's description, one line per
 * endpoint (about 3,000 tokens), and the model switches on what it needs: the
 * tools it names become active from the next step, with their full schema
 * (`streamAnswer` reads `loaded` in `prepareStep`). A question the core set
 * answers costs nothing more; one that needs a loaded tool costs one step.
 */
export function toolLoader(catalogue: ReadonlyMap<string, string>): {
  tools: ToolSet;
  loaded: ReadonlySet<string>;
  repair: ToolCallRepairFunction<ToolSet>;
} {
  const loaded = new Set<string>();
  const lines = [...catalogue].map(([name, summary]) => `${name}: ${oneLine(summary)}`).join("\n");
  return {
    loaded,
    // A model that calls a listed tool without loading it first has its call
    // turned into the load it skipped: it reads "loaded, call it next" and
    // calls it, where an error sent it elsewhere. Measured on the bench of
    // 2026-12-24: nemotron called the battles tool straight from the list,
    // was refused, fell back on the period endpoint and invented its figures.
    repair: async ({ toolCall, error }) =>
      NoSuchToolError.isInstance(error) && catalogue.has(toolCall.toolName)
        ? {
            ...toolCall,
            toolName: CHAT_LOAD_TOOL,
            input: JSON.stringify({ names: [toolCall.toolName] }),
          }
        : null,
    tools: {
      [CHAT_LOAD_TOOL]: tool({
        description: `Switch on more of the site's API tools. Your active tools cover players, clans, vehicles, maps, leaderboards and the glossary; the site holds much more, listed below, including live streams (read for a few seconds) and the reader's own data (endpoints ending in /me, /mine, /editable). When a question needs one of these, call this with their names (up to ${MAX_LOAD}): they become callable from your next step, with their parameters. Load before saying the site does not hold something.\n\n${lines}`,
        inputSchema: jsonSchema<{ names: string[] }>({
          type: "object",
          properties: {
            names: {
              type: "array",
              items: { type: "string" },
              maxItems: MAX_LOAD,
              description: "Tool names from the list, exactly as written.",
            },
          },
          required: ["names"],
        }),
        execute: async ({ names }: { names: string[] }) => {
          const asked = [...new Set((Array.isArray(names) ? names : []).map((n) => String(n).trim()))];
          const known = asked.filter((n) => catalogue.has(n)).slice(0, MAX_LOAD);
          const unknown = asked.filter((n) => !catalogue.has(n));
          for (const name of known) loaded.add(name);
          const parts = [];
          if (known.length > 0) parts.push(`Loaded: ${known.join(", ")}. Call them from your next step.`);
          if (unknown.length > 0) parts.push(`Not in the list: ${unknown.join(", ")}. Use names exactly as listed.`);
          if (asked.length > MAX_LOAD) parts.push(`At most ${MAX_LOAD} per call.`);
          return parts.join(" ") || "No tool named.";
        },
      }),
    },
  };
}
