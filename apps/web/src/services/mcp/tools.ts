import spec from "@/services/openapi/openapi.generated.json";

type OpenApiSchema = Record<string, unknown> & {
  allOf?: OpenApiSchema[];
  enum?: unknown[];
  description?: string;
  deprecated?: boolean;
  $ref?: string;
};
type OpenApiParam = {
  name: string;
  required?: boolean;
  description?: string;
  schema?: OpenApiSchema;
};
type OpenApiOperation = {
  operationId: string;
  summary?: string;
  description?: string;
  parameters?: OpenApiParam[];
};
type OpenApiSpec = {
  paths?: Record<string, { get?: OpenApiOperation }>;
  components?: { schemas?: Record<string, OpenApiSchema> };
};

const COMPONENT_PREFIX = "#/components/schemas/";

function deriveToolName(operationId: string): string {
  return operationId
    .replace(/^get-/, "")
    // `{region}` is on every route: drop it as noise. Other path params are
    // kept as `by-<name>` so distinct routes never collapse to the same tool
    // name (e.g. `/tanks` vs `/tanks/{slug}` must stay distinct, or the MCP
    // server throws "already registered" on the second registerTool).
    .replace(/\{region\}-?/g, "")
    .replace(/\{([^}]+)\}/g, "by-$1")
    .replace(/-+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * A parameter's schema with every `$ref` replaced by the component it names.
 * A tool's input schema travels alone, with no `components` beside it, so a
 * reference left in it points at nothing: the agent then sees a parameter
 * with no description and no enum and guesses what it means (the chat read
 * `languages`, a "true"/"false" flag, as the filter `lang` is, and passed it a
 * list of codes).
 */
function resolveRefs(schema: OpenApiSchema, depth = 0): OpenApiSchema {
  if (depth > 8) return schema;
  const ref = schema.$ref;
  if (typeof ref === "string" && ref.startsWith(COMPONENT_PREFIX)) {
    const target = (spec as OpenApiSpec).components?.schemas?.[ref.slice(COMPONENT_PREFIX.length)];
    const rest = { ...schema };
    delete rest.$ref;
    return target ? { ...resolveRefs(target, depth + 1), ...rest } : rest;
  }
  if (Array.isArray(schema.allOf)) {
    return { ...schema, allOf: schema.allOf.map((branch) => resolveRefs(branch, depth + 1)) };
  }
  return schema;
}

function flattenAllOf(schema: OpenApiSchema): OpenApiSchema {
  if (Array.isArray(schema.allOf) && schema.allOf.length === 1) {
    // The wrapper's own keys win over the branch's, minus the wrapper itself.
    const rest = { ...schema };
    delete rest.allOf;
    return { ...schema.allOf[0], ...rest };
  }
  return schema;
}

function buildJsonSchema(params: OpenApiParam[]): ToolInputSchema {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const p of params) {
    const s = p.schema ? flattenAllOf(resolveRefs(p.schema)) : {};
    // A deprecated alias is left out: offered beside the name that replaced
    // it, it is one more look-alike for an agent to pick wrongly.
    if (s.deprecated) continue;
    properties[p.name] = { ...s, ...(p.description ? { description: p.description } : {}) };
    if (p.required) required.push(p.name);
  }
  return { type: "object", properties, ...(required.length ? { required } : {}) };
}

export type ToolInputSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
};

export type ToolDef = {
  name: string;
  description: string;
  /** The operation's long description, when it has one. The MCP server lists
   * the summary alone; the site's AI chat gives its model both. */
  details?: string;
  inputSchema: ToolInputSchema;
  path: string;
};

// Every documented GET, derived once at module load from the generated
// OpenAPI spec, the SSE streams included: the site's AI chat reads one by
// taking what it says in its first seconds (`services/chat/stream-read`).
export const ALL_TOOL_DEFS: ToolDef[] = Object.entries(
  (spec as OpenApiSpec).paths ?? {},
)
  .filter(([, item]) => !!item.get?.operationId)
  .map(([path, item]) => {
    const op = item.get!;
    return {
      name: deriveToolName(op.operationId),
      description: op.summary ?? op.description ?? `GET /api${path}`,
      details: op.summary ? op.description : undefined,
      inputSchema: buildJsonSchema(op.parameters ?? []),
      path,
    };
  });

// The MCP server's tools: SSE endpoints (/sse) are excluded, since an MCP
// call waits for a response and a stream never ends.
export const TOOL_DEFS: ToolDef[] = ALL_TOOL_DEFS.filter((d) => !d.path.endsWith("/sse"));

// Fail loud at module load if two operations derive the same tool name: the MCP
// server registers tools by name and throws on a duplicate, which would 500
// every request. This turns a future collision into a build/dev-time error
// instead of a silent production outage.
const seenToolNames = new Set<string>();
for (const { name, path } of ALL_TOOL_DEFS) {
  if (seenToolNames.has(name)) {
    throw new Error(
      `Duplicate MCP tool name "${name}" (from ${path}). deriveToolName must map each API route to a unique name.`,
    );
  }
  seenToolNames.add(name);
}

/**
 * Builds the path + query string for an API call given a URL template and
 * agent-supplied arguments. Path parameters (`{key}`) are substituted inline;
 * remaining keys become query params.
 */
export function buildApiPath(template: string, args: Record<string, unknown>): string {
  let path = template;
  const query: Record<string, string> = {};
  for (const [key, val] of Object.entries(args)) {
    if (val == null) continue;
    if (path.includes(`{${key}}`)) {
      path = path.replace(`{${key}}`, encodeURIComponent(String(val)));
    } else {
      query[key] = String(val);
    }
  }
  const qs = new URLSearchParams(query).toString();
  return qs ? `${path}?${qs}` : path;
}
