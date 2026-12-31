/**
 * What an API route is called when an agent asks for it.
 *
 * Its own module, free of the spec and of everything else, because it is the
 * one piece of the MCP catalogue a test can read: the rest is the generated
 * document and the server that registers it.
 */

/** One route's name, from its operation id. */
function nameFrom(operationId: string, dropRegion: boolean): string {
  const base = operationId.replace(/^get-/, "");
  return (dropRegion ? base.replace(/\{region\}-?/g, "") : base)
    // Other path params are kept as `by-<name>` so distinct routes never
    // collapse to one name (`/tanks` against `/tanks/{slug}`).
    .replace(/\{([^}]+)\}/g, "by-$1")
    .replace(/-+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Every route's tool name, derived together so they cannot collide.
 *
 * `{region}` is dropped as noise, which it is on a site where almost every
 * route carries one and no agent has to be told. It stopped being noise the
 * day a section got a region-less address beside its regional one: the replay
 * catalogue is read across every server at once, so `/battles` and
 * `/{region}/battles` both wanted the name `battles` and the MCP server throws
 * on the second registration, which took a whole image build down.
 *
 * So the region is dropped only while that leaves the name unique, and the
 * route that keeps it is the one that has one. Derived over the whole set in
 * one pass rather than per route, so which of a colliding pair keeps the bare
 * name cannot depend on the order they were read in.
 */
export function deriveToolNames(operationIds: readonly string[]): string[] {
  const dropped = operationIds.map((id) => nameFrom(id, true));
  const seen = new Map<string, number>();
  for (const name of dropped) seen.set(name, (seen.get(name) ?? 0) + 1);
  return operationIds.map((id, at) =>
    (seen.get(dropped[at]!) ?? 0) > 1 ? nameFrom(id, false) : dropped[at]!,
  );
}
