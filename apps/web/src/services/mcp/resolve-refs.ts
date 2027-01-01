export type OpenApiSchema = Record<string, unknown> & {
  allOf?: OpenApiSchema[];
  enum?: unknown[];
  description?: string;
  deprecated?: boolean;
  $ref?: string;
};

const COMPONENT_PREFIX = "#/components/schemas/";

/** The keys under which a schema nests one schema, or a list or map of them. */
const NESTED_ONE = ["items", "additionalProperties", "not"] as const;
const NESTED_LIST = ["allOf", "anyOf", "oneOf", "prefixItems"] as const;

/**
 * A schema with every `$ref` replaced by the component it names, at any depth.
 *
 * A tool's input schema travels alone, with no `components` beside it, so a
 * reference left in it points at nothing: the agent then sees a parameter
 * with no description and no enum and guesses what it means (the chat read
 * `languages`, a "true"/"false" flag, as the filter `lang` is, and passed it a
 * list of codes). Resolving the top level alone was
 * not enough: the tournament catalogue's `modes` is an array whose ITEMS are a
 * reference, it reached the chat as is, and `z.fromJSONSchema` threw
 * "Reference not found" on it, which took every answer down with it from
 * 2026-12-30 to 2027-01-01. A reference naming no component is dropped,
 * keeping whatever sits beside it, and the depth is bounded so a component
 * that names itself cannot loop.
 */
export function resolveRefs(
  schema: OpenApiSchema,
  components: Record<string, OpenApiSchema>,
  depth = 0,
): OpenApiSchema {
  if (depth > 8 || !schema || typeof schema !== "object") return schema;
  const ref = schema.$ref;
  if (typeof ref === "string") {
    const rest: OpenApiSchema = { ...schema };
    delete rest.$ref;
    const target = ref.startsWith(COMPONENT_PREFIX)
      ? components[ref.slice(COMPONENT_PREFIX.length)]
      : undefined;
    const merged = target ? { ...target, ...rest } : rest;
    return resolveRefs(merged, components, depth + 1);
  }
  const out: OpenApiSchema = { ...schema };
  for (const key of NESTED_ONE) {
    const value = schema[key];
    if (value && typeof value === "object" && !Array.isArray(value))
      out[key] = resolveRefs(value as OpenApiSchema, components, depth + 1);
  }
  for (const key of NESTED_LIST) {
    const value = schema[key];
    if (Array.isArray(value))
      out[key] = value.map((branch) => resolveRefs(branch as OpenApiSchema, components, depth + 1));
  }
  const properties = schema.properties;
  if (properties && typeof properties === "object" && !Array.isArray(properties)) {
    out.properties = Object.fromEntries(
      Object.entries(properties).map(([name, value]) => [
        name,
        resolveRefs(value as OpenApiSchema, components, depth + 1),
      ]),
    );
  }
  return out;
}
