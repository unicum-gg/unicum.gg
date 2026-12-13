import { jsonSchema, type JSONSchema7, type Schema } from "ai";
import { z } from "zod";
import type { ToolInputSchema } from "@/services/mcp/tools";

type ParamSchema = { type?: string; minimum?: number; maximum?: number };

/**
 * The arguments as the API reads them. A query string carries text, so a
 * number where the schema says text (`min_tier: 8`) and text where it says a
 * number (`limit: "100"`) are the same request, and a figure outside its
 * range is clamped by the endpoint itself. Normalising those here keeps a
 * call that is right in substance from costing the answer a step. A null is
 * an argument left out.
 */
function normalise(properties: Record<string, unknown>, input: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === null || value === undefined) continue;
    const schema = (properties[key] ?? {}) as ParamSchema;
    if (schema.type === "string" && (typeof value === "number" || typeof value === "boolean")) {
      out[key] = String(value);
    } else if ((schema.type === "integer" || schema.type === "number") && typeof value !== "object") {
      const n = Number(value);
      out[key] = Number.isFinite(n)
        ? Math.min(schema.maximum ?? Infinity, Math.max(schema.minimum ?? -Infinity, n))
        : value;
    } else {
      out[key] = value;
    }
  }
  return out;
}

/**
 * The input schema of a chat tool backed by one API endpoint: the documented
 * parameters and nothing else, enforced by the AI SDK before the tool runs.
 *
 * The API ignores an argument it does not take and a value it does not
 * accept, and answers as if neither had been sent: `languages: ["fi"]` (a
 * "true"/"false" flag handed a list of codes) returned the whole board, which
 * the model then read as the Finnish one. Refused here, the call never reaches
 * the API: the SDK turns the refusal into a tool error the model reads on its
 * next step, with what was wrong, and the page shows the call as failed.
 */
export function apiToolInputSchema(schema: ToolInputSchema): Schema<Record<string, unknown>> {
  const closed = { ...schema, additionalProperties: false } as JSONSchema7;
  const validator = z.fromJSONSchema(closed as z.core.JSONSchema.JSONSchema);
  return jsonSchema<Record<string, unknown>>(closed, {
    validate: (input) => {
      const result = validator.safeParse(normalise(schema.properties, input));
      return result.success
        ? { success: true, value: result.data as Record<string, unknown> }
        : {
            success: false,
            error: new Error(
              `${z.prettifyError(result.error)}\nNothing was read. Correct the arguments to what the tool's schema allows and call it again.`,
            ),
          };
    },
  });
}
