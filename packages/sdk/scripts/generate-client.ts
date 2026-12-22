import { mkdir, readFile, writeFile } from "node:fs/promises";
// Env-free subpath (region.ts imports nothing), so the generator reads the
// region enum without pulling the WG transport → env validation into codegen.
import { Region, REGIONS } from "@unicum.gg/wargaming/region";

/**
 * Generates the whole fluent client (`src/generated/client.ts`) from the OpenAPI
 * spec. The model is a **denylist**: every documented path is mapped to a fluent
 * method UNLESS it is excluded, and every exclusion is logged (never silent):
 *
 * - **Auto-excluded** — structurally not `await`-able JSON: SSE paths (ending
 *   `/sse`) and NDJSON streams (ending `/ndjson`). These are the hand-written
 *   `.live()`/`.online()`/`.searchStream()` specials wired from the config below.
 * - **Manually excluded** — an explicit list (currently the generic `/og` text
 *   card, consumed as a URL string, which has no region to hang a tree on).
 *
 * Everything else is generated. Method signatures come straight from the spec:
 * a query with 0 params → `m()`, exactly 1 param → a bare positional arg
 * (`search(q)`, `compare(names: string[])`), 2+ → a `query` object, optional
 * when every parameter is (`top(q?)`).
 * Region resources (players/clans/tanks) get their configured ergonomic names;
 * the `/og/{region}/…` prefix mirrors the path into `unicum.og.eu.players("x")`.
 */

const SPEC_URL =
  process.env.UNICUM_OPENAPI_URL ?? "http://localhost:3000/api/openapi.json";
const SPEC_FILE = new URL(
  "../../../apps/web/src/services/openapi/openapi.generated.json",
  import.meta.url,
);
const OUT = new URL("../src/generated/client.ts", import.meta.url);

type Resource = {
  name: string;
  key: string;
  client: string;
  /** Fluent method for the bare `/{region}/{res}/{key}` endpoint. */
  root: string;
  /** Fluent method for the bare `/{region}/{res}` endpoint, if any. */
  namespaceRoot?: string;
  /** Runtime helper for the instance SSE `.live()` (auto-excluded `/sse` path). */
  liveHelper?: string;
  /** Emit the NDJSON `.searchStream()` (auto-excluded `/search/ndjson` path). */
  searchStream?: boolean;
};

/** Conventional name for a namespace's own listing: `tanks.list()`, and by the
 * same rule `streamers.list()`. */
const NAMESPACE_LIST = "list";
/** Name the SSE subscription takes on whatever declares one. */
const LIVE_METHOD = "live";

const RESOURCES: Resource[] = [
  {
    name: "players",
    key: "nickname",
    client: "PlayerClient",
    root: "detail",
    liveHelper: "subscribePlayerLive",
    searchStream: true,
  },
  {
    name: "clans",
    key: "tag",
    client: "ClanClient",
    root: "overview",
    liveHelper: "subscribeClanLive",
    searchStream: true,
  },
  {
    name: "tanks",
    key: "slug",
    client: "TankClient",
    root: "performance",
    namespaceRoot: NAMESPACE_LIST,
    searchStream: true,
  },
  {
    name: "maps",
    key: "slug",
    client: "MapClient",
    root: "detail",
    namespaceRoot: NAMESPACE_LIST,
    searchStream: true,
  },
  {
    // Keyed by the tournament system's own numeric id rather than a slug: a
    // tournament has no stable name (the nightly ladders are all "1v1 Tier VI
    // - 17:00 CEST - N°38"), so the id is the only thing that addresses one.
    name: "tournaments",
    key: "id",
    client: "TournamentClient",
    root: "detail",
    namespaceRoot: NAMESPACE_LIST,
  },
  {
    // Keyed by the game's own `arenaUniqueID`, which is the only thing that
    // addresses a battle: it has no name, no slug, and the same map is played
    // thousands of times a day. A string rather than a number, because the id
    // runs to 19 digits.
    name: "battles",
    key: "id",
    client: "BattleClient",
    root: "detail",
    // `/{region}/battles` is the replay catalogue, every battle whose file was
    // archived: `unicum.eu.battles.list(query)`.
    namespaceRoot: NAMESPACE_LIST,
  },
];

/**
 * A region-scoped namespace that addresses no entity. `/{region}/server/stats`
 * hangs off `unicum.eu.server.stats()` rather than flattening into
 * `unicum.eu.serverStats()`, which is what a region path with no resource entry
 * otherwise becomes. Same idea as `GLOBALS`, one level down.
 *
 * `online` wires the SSE subscription the spec cannot express: an `/sse` path is
 * auto-excluded, so the runtime helper is the only way it reaches the client.
 */
/** Enum entries for the regions the API actually serves, so a realm declared in
 * `Region` but absent from `REGIONS` (China today) never gets a getter that
 * would call an endpoint answering 404. */
function servedRegionEntries(): [string, Region][] {
  return (Object.entries(Region) as [string, Region][]).filter(([, value]) =>
    (REGIONS as Region[]).includes(value),
  );
}

type RegionNamespace = { name: string; doc: string; online?: boolean };

const REGION_NAMESPACES: RegionNamespace[] = [
  {
    name: "server",
    doc: "This region's game servers: live population and its recorded history.",
    online: true,
  },
];

/** Name the players-online SSE subscription takes on a namespace declaring one. */
const ONLINE_METHOD = "online";

/**
 * A resource that is not region-scoped. Most are a flat namespace
 * (`unicum.streamers.list()`); one that addresses a single entity declares a
 * `key`, and then it also becomes callable: `unicum.glossary("wn8").detail()`,
 * the same shape a region resource has, minus the region.
 */
type Global = {
  name: string;
  /** Wire the SSE subscription this namespace owns. */
  live?: boolean;
  /** Path parameter addressing one entity: `/glossary/{slug}`. */
  key?: string;
  /** Class name for that entity's client. Required with `key`. */
  client?: string;
  /** Fluent method for the bare `/{name}/{key}` endpoint. */
  root?: string;
};

const GLOBALS: Global[] = [
  { name: "streamers", live: true },
  // Plural and region-less on purpose, next to the region-scoped `server`
  // namespace above: `/servers/…` is every region's servers at once, which is
  // the only shape a comparison can take.
  { name: "servers" },
  { name: "support" },
  // The site's, the mod's and the bot's own usage, region-less: each is one
  // product used on every server.
  { name: "usage" },
  // Replays sent from the site rather than the mod, region-less because the
  // region is the signed-in account's own, never a parameter to pick.
  { name: "replays" },
  // The colour scales, region-less: a threshold is the same on every server.
  { name: "ratings" },
  {
    name: "glossary",
    key: "slug",
    client: "GlossaryTermClient",
    root: "detail",
  },
  // A Twitch channel, by login: `unicum.twitch("license__").badges()`.
  { name: "twitch", key: "login", client: "TwitchChannelClient" },
];
/** Region-scoped view prefixes (before `{region}`): `/og/{region}/…`. */
const PREFIXES = ["og"] as const;
/** Explicit manual exclusions (logged): the generic `/og` (no region to nest),
 * `/mcp` (a POST JSON-RPC protocol transport, not a data endpoint), and the
 * team OG card, whose path nests a second key under the resource key
 * (`/og/{region}/tournaments/{id}/team/{teamId}`). The og tree models one key
 * per resource: a root taking it, plus flat namespace methods. A second keyed
 * level would have to make the ROOT CALL return a handle that is itself
 * callable, which is a shape change rather than a mapping. The card stays
 * documented and reachable by URL; only the fluent helper is absent. */
const MANUAL_EXCLUDE = new Set<string>([
  "/og",
  "/mcp",
  "/og/{region}/tournaments/{id}/team/{teamId}",
]);

const byName = new Map(RESOURCES.map((r) => [r.name, r]));
const prefixNames = new Set<string>(PREFIXES);

function autoExcluded(path: string): "sse" | "ndjson" | null {
  if (path.includes("/sse")) return "sse";
  if (path.endsWith("/ndjson")) return "ndjson";
  return null;
}

type QueryParam = { name: string; required: boolean };
type Endpoint = {
  path: string;
  method: "GET" | "POST";
  query: QueryParam[];
  /** The endpoint takes a JSON request body, so the method needs a parameter
   * for it. Without this the emitted method compiled and sent nothing, which is
   * worse than not existing: a caller reaching for the SDK got an empty POST. */
  hasBody: boolean;
  doc: string | null;
};

type Spec = {
  paths: Record<
    string,
    Record<
      string,
      | {
          parameters?: { in: string; name: string; required?: boolean }[];
          requestBody?: unknown;
          summary?: string;
          description?: string;
        }
      | undefined
    >
  >;
};

function segmentsOf(path: string): string[] {
  return path.split("/").filter(Boolean);
}
function isParam(seg: string): boolean {
  return seg.startsWith("{") && seg.endsWith("}");
}
function camel(parts: string[]): string {
  return parts
    .join("-")
    .split(/[-_]/)
    .filter(Boolean)
    .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join("");
}
function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function singular(name: string): string {
  return name.replace(/s$/, "");
}

async function loadSpec(): Promise<Spec> {
  try {
    return JSON.parse(await readFile(SPEC_FILE, "utf8")) as Spec;
  } catch {
    const res = await fetch(SPEC_URL);
    if (!res.ok) {
      throw new Error(
        `No spec on disk at ${SPEC_FILE.pathname} and could not fetch ${SPEC_URL} (${res.status}).`,
      );
    }
    return (await res.json()) as Spec;
  }
}

async function loadEndpoints(): Promise<Endpoint[]> {
  const spec = await loadSpec();
  const out: Endpoint[] = [];
  for (const [path, ops] of Object.entries(spec.paths)) {
    for (const method of ["get", "post"] as const) {
      const op = ops[method];
      if (!op) continue;
      const query = (op.parameters ?? [])
        .filter((p) => p.in === "query")
        .map((p) => ({ name: p.name, required: p.required === true }));
      const doc = (op.summary ?? op.description ?? "").split("\n")[0].trim() || null;
      out.push({
        path,
        method: method.toUpperCase() as "GET" | "POST",
        query,
        hasBody: Boolean(op.requestBody),
        doc,
      });
    }
  }
  return out;
}

// ── query → signature (single-param unwrap) ──────────────────────────────────

type QSig = {
  /** Typed parameter list for the method/member declaration. */
  typed: string;
  /** Untyped arrow param name(s) for a namespace assign. */
  arg: string;
  /** Extra args to `buildUrl(...)`. */
  urlArg: string;
  /** The `query: …` fragment inside the openapi-fetch `params` (leading comma). */
  callQuery: string;
};

function qsig(ep: Endpoint): QSig {
  if (ep.query.length === 0) {
    return { typed: "", arg: "", urlArg: "", callQuery: "" };
  }
  if (ep.query.length === 1) {
    const p = ep.query[0];
    const opt = p.required ? "" : "?";
    return {
      typed: `${p.name}${opt}: NonNullable<QueryOf<"${ep.path}">>["${p.name}"]`,
      arg: p.name,
      urlArg: `, { ${p.name} }`,
      callQuery: `, query: { ${p.name} }`,
    };
  }
  // Optional only when every parameter is: a query object holding a required
  // parameter cannot be left out, and typing it as if it could made the
  // generated call itself a type error (openapi-fetch is handed `undefined`
  // where it demands the object).
  const optional = ep.query.every((p) => !p.required) ? "?" : "";
  return {
    typed: `query${optional}: QueryOf<"${ep.path}">`,
    arg: "query",
    urlArg: ", query",
    callQuery: ", query",
  };
}

function docComment(ep: Endpoint): string {
  return ep.doc ? `  /** ${ep.doc} */\n` : "";
}

/**
 * The body half of a method's shape. Empty for every GET, and for a POST that
 * takes none, so the emitters can splice these in unconditionally.
 *
 * A body is always the last parameter and always required: an endpoint that
 * declares one does not work without it, which is exactly the bug this fixes.
 */
type BSig = { typed: string; arg: string; call: string };

function bsig(ep: Endpoint): BSig {
  if (!ep.hasBody) return { typed: "", arg: "", call: "" };
  return {
    typed: `body: BodyOf<"${ep.path}">`,
    arg: "body",
    call: ", body",
  };
}

/** Parameter list for a declaration, body appended after the query. */
function params(q: QSig, b: BSig): string {
  return [q.typed, b.typed].filter(Boolean).join(", ");
}

/** The response type: `Data<>` reads a path's GET, so a POST needs its own. */
function resultOf(ep: Endpoint): string {
  return ep.method === "POST"
    ? `PostData<"${ep.path}">`
    : `Data<"${ep.path}">`;
}

// ── main-tree emitters ───────────────────────────────────────────────────────

/**
 * A method on an entity client, reading its key off `this`.
 *
 * `path` is the object literal that addresses the entity, which is the only
 * thing that differs between a region resource (`{ region, tag }`) and a global
 * one (`{ slug }`). Everything else, the signature, the URL, the call, has to
 * stay identical across the two, so it is written once.
 */
function emitEntityMember(
  ep: Endpoint,
  path: string,
  method: string,
  /** Trailing path parameter of a keyed sub-resource, e.g. the `slug` of
   * `/players/{nickname}/tanks/{slug}`. Taken as the method's first argument. */
  subKey?: string,
): string {
  const q = qsig(ep);
  const b = bsig(ep);
  const args = [subKey ? `${subKey}: string` : "", params(q, b)]
    .filter(Boolean)
    .join(", ");
  return `${docComment(ep)}  ${method}(${args}) {
    const path = ${path};
    return handle(
      buildUrl(this.baseUrl, "${ep.path}", path${q.urlArg}),
      () => this.api.${ep.method}("${ep.path}", { params: { path${q.callQuery} }${b.call} }),
    );
  }`;
}

function emitInstance(
  ep: Endpoint,
  r: Resource,
  method: string,
  subKey?: string,
): string {
  const path = subKey
    ? `{ region: this.region as ServedRegion, ${r.key}: this.${r.key}, ${subKey} }`
    : `{ region: this.region as ServedRegion, ${r.key}: this.${r.key} }`;
  return emitEntityMember(ep, path, method, subKey);
}

function emitRoot(ep: Endpoint, method: string): string {
  const q = qsig(ep);
  const b = bsig(ep);
  const opts = q.callQuery
    ? `{ params: {${q.callQuery.slice(1)} }${b.call} }`
    : b.call
      ? `{${b.call.slice(1)} }`
      : "{}";
  return `${docComment(ep)}  ${method}(${params(q, b)}) {
    return handle(
      buildUrl(this.baseUrl, "${ep.path}"${q.urlArg ? `, undefined${q.urlArg}` : ""}),
      () => this.api.${ep.method}("${ep.path}", ${opts}),
    );
  }`;
}

function emitRegion(ep: Endpoint, method: string): string {
  const q = qsig(ep);
  const b = bsig(ep);
  return `${docComment(ep)}  ${method}(${params(q, b)}) {
    return handle(
      buildUrl(this.baseUrl, "${ep.path}", { region: this.region as ServedRegion }${q.urlArg}),
      () => this.api.${ep.method}("${ep.path}", { params: { path: { region: this.region as ServedRegion }${q.callQuery} }${b.call} }),
    );
  }`;
}

function emitNamespaceMember(ep: Endpoint, method: string): string {
  const q = qsig(ep);
  const b = bsig(ep);
  return `${docComment(ep)}  ${method}(${params(q, b)}): RequestHandle<${resultOf(ep)}>;`;
}

function emitNamespaceAssign(
  ep: Endpoint,
  method: string,
  region = "this.region as ServedRegion",
): string {
  const q = qsig(ep);
  const b = bsig(ep);
  const args = [q.arg, b.arg].filter(Boolean).join(", ");
  return `    ns.${method} = (${args}) =>
      handle(
        buildUrl(this.baseUrl, "${ep.path}", { region: ${region} }${q.urlArg}),
        () =>
          this.api.${ep.method}("${ep.path}", {
            params: { path: { region: ${region} }${q.callQuery} }${b.call},
          }),
      );`;
}

function emitGlobalInstance(ep: Endpoint, g: Global, method: string): string {
  return emitEntityMember(ep, `{ ${g.key}: this.${g.key} }`, method);
}

function emitGlobalMember(ep: Endpoint, method: string): string {
  const q = qsig(ep);
  const b = bsig(ep);
  return `${docComment(ep)}  ${method}(${params(q, b)}): RequestHandle<${resultOf(ep)}>;`;
}

function emitGlobalAssign(ep: Endpoint, method: string): string {
  const q = qsig(ep);
  const b = bsig(ep);
  const pathArg = q.urlArg ? `, undefined${q.urlArg}` : "";
  const opts = q.callQuery
    ? `{ params: {${q.callQuery.slice(1)} }${b.call} }`
    : b.call
      ? `{${b.call.slice(1)} }`
      : "{}";
  const args = [q.arg, b.arg].filter(Boolean).join(", ");
  return `    ns.${method} = (${args}) =>
      handle(buildUrl(this.baseUrl, "${ep.path}"${pathArg}), () =>
        this.api.${ep.method}("${ep.path}", ${opts}),
      );`;
}

// ── classification into buckets ──────────────────────────────────────────────

type Buckets = {
  instance: Map<string, string[]>;
  nsMember: Map<string, string[]>;
  nsAssign: Map<string, string[]>;
  region: string[];
  root: string[]; // top-level Unicum methods (e.g. /health)
  og: Map<string, Endpoint[]>; // og resource name -> its endpoints
  excluded: { path: string; reason: string }[];
  unmapped: string[];
};

function bucketize(endpoints: Endpoint[]): Buckets {
  const b: Buckets = {
    instance: new Map(),
    nsMember: new Map(),
    nsAssign: new Map(),
    region: [],
    root: [],
    og: new Map(),
    excluded: [],
    unmapped: [],
  };
  const push = (m: Map<string, string[]>, k: string, v: string) =>
    m.set(k, [...(m.get(k) ?? []), v]);

  for (const ep of endpoints) {
    const auto = autoExcluded(ep.path);
    if (auto) {
      b.excluded.push({ path: ep.path, reason: `auto:${auto}` });
      continue;
    }
    if (MANUAL_EXCLUDE.has(ep.path)) {
      b.excluded.push({ path: ep.path, reason: "manual" });
      continue;
    }

    const segs = segmentsOf(ep.path);

    // Global namespace (streamers/support).
    const global = GLOBALS.find((g) => g.name === segs[0]);
    if (global?.key) {
      const rest = segs.slice(1);
      if (rest.length === 0) {
        // `/glossary` is the namespace's own listing, like every other one.
        push(b.nsMember, global.name, emitGlobalMember(ep, NAMESPACE_LIST));
        push(b.nsAssign, global.name, emitGlobalAssign(ep, NAMESPACE_LIST));
      } else if (isParam(rest[0])) {
        // `/glossary/{slug}` and anything hanging off it, on the entity client.
        const sub = rest.slice(1);
        if (sub.some(isParam)) b.unmapped.push(ep.path);
        else {
          const m = sub.length === 0 ? (global.root ?? "detail") : camel(sub);
          push(b.instance, global.name, emitGlobalInstance(ep, global, m));
        }
      } else if (!rest.some(isParam)) {
        // A sibling of the listing that names no entity: a namespace method.
        push(b.nsMember, global.name, emitGlobalMember(ep, camel(rest)));
        push(b.nsAssign, global.name, emitGlobalAssign(ep, camel(rest)));
      } else {
        b.unmapped.push(ep.path);
      }
      continue;
    }
    if (global) {
      // `/streamers/live` derives to `live`, which the SSE subscription below
      // already owns on a namespace declaring one. The JSON endpoint behind it
      // is that namespace's listing, so it takes the listing name every other
      // namespace uses (`tanks.list()`) rather than a hand-kept alias.
      const derived = camel(segs.slice(1));
      const reserved = global.live && derived === LIVE_METHOD;
      const method = reserved ? NAMESPACE_LIST : derived;
      push(b.nsMember, segs[0], emitGlobalMember(ep, method));
      push(b.nsAssign, segs[0], emitGlobalAssign(ep, method));
      continue;
    }

    // Region-scoped view prefix (`/og/{region}/…`) → the og tree.
    if (prefixNames.has(segs[0]) && isParam(segs[1])) {
      const res = segs[2];
      if (res) (b.og.get(res) ?? b.og.set(res, []).get(res)!).push(ep);
      continue;
    }

    if (!isParam(segs[0])) {
      // A single-segment path with no parameters becomes a method on `Unicum`
      // itself: `/health` reads, `/feedback` writes, and both are the whole
      // resource. The verb used to be part of the rule, which left a documented
      // POST unmapped for no reason other than not having been thought of.
      // Anything deeper without a region is still loud.
      if (segs.length === 1) {
        b.root.push(emitRoot(ep, camel(segs)));
      } else {
        b.unmapped.push(ep.path);
      }
      continue;
    }

    const rest = segs.slice(1);

    // A region-scoped namespace that names no entity: its endpoints become
    // methods on `unicum.eu.<name>`, and a key deeper in would be an entity
    // with its own client, which belongs in RESOURCES rather than being guessed
    // at here.
    const regionNs = REGION_NAMESPACES.find((n) => n.name === rest[0]);
    if (regionNs) {
      const sub = rest.slice(1);
      if (sub.some(isParam)) {
        b.unmapped.push(ep.path);
      } else {
        const m = sub.length === 0 ? NAMESPACE_LIST : camel(sub);
        push(b.nsMember, regionNs.name, emitNamespaceMember(ep, m));
        push(b.nsAssign, regionNs.name, emitNamespaceAssign(ep, m));
      }
      continue;
    }

    const resource = byName.get(rest[0]);
    if (!resource) {
      // A region path carrying no key parameter is a plain method on the region
      // client, however deep: `/{region}/videos` reads and
      // `/{region}/videos/suggest` writes, and neither names an entity. The
      // depth used to be capped at one segment, which left the second unmapped
      // for the same reason the root branch above once dropped a documented
      // POST: nobody had written a path shaped like that yet.
      //
      // A parameter deeper in is a different thing entirely, an entity with its
      // own sub-resources, and belongs in RESOURCES where it gets a client of
      // its own. That stays loud rather than being guessed at.
      if (!rest.some(isParam)) b.region.push(emitRegion(ep, camel(rest)));
      else b.unmapped.push(ep.path);
      continue;
    }

    const afterRes = rest.slice(1);
    if (afterRes.length === 0) {
      if (resource.namespaceRoot) {
        const m = resource.namespaceRoot;
        push(b.nsMember, resource.name, emitNamespaceMember(ep, m));
        push(b.nsAssign, resource.name, emitNamespaceAssign(ep, m));
      } else {
        b.unmapped.push(ep.path);
      }
    } else if (isParam(afterRes[0])) {
      const sub = afterRes.slice(1);
      // A sub-resource of the entity, keyed by a second path parameter:
      // `/players/{nickname}/tanks/{slug}`, and anything hanging off that key.
      // It stays a method on the entity, named after the thing addressed
      // (singular, since one is returned) plus whatever follows the key, and
      // taking that key as its first argument:
      // `players("Animal").tank("is-7")`, and a `.../{slug}/videos` would
      // likewise be `players("Animal").tankVideos("is-7")`.
      //
      // Only one key is placed. Two of them in the same tail has no obvious
      // signature, so it falls through to UNMAPPED rather than being pasted
      // into an identifier.
      const keyAt = sub.findIndex(isParam);
      const oneKey = keyAt >= 0 && sub.filter(isParam).length === 1;
      if (oneKey) {
        const m = camel([
          singular(camel(sub.slice(0, keyAt))),
          ...sub.slice(keyAt + 1),
        ]);
        push(
          b.instance,
          resource.name,
          emitInstance(ep, resource, m, sub[keyAt].slice(1, -1)),
        );
      } else if (sub.some(isParam)) {
        b.unmapped.push(ep.path);
      } else {
        const m = sub.length === 0 ? resource.root : camel(sub);
        push(b.instance, resource.name, emitInstance(ep, resource, m));
      }
    } else {
      const m = camel(afterRes);
      push(b.nsMember, resource.name, emitNamespaceMember(ep, m));
      push(b.nsAssign, resource.name, emitNamespaceAssign(ep, m));
    }
  }
  return b;
}

// ── special (non-spec) method emitters ───────────────────────────────────────

function instanceLive(r: Resource): string {
  if (!r.liveHelper) return "";
  return `

  /** Subscribe to live updates for this ${singular(r.name)} (SSE). Browser-only. */
  live(onUpdate: (event: LiveUpdate) => void, onError?: (error: Event) => void): Unsubscribe {
    return ${r.liveHelper}(this.baseUrl, this.region, this.${r.key}, onUpdate, onError);
  }`;
}

function searchStreamMember(r: Resource): string {
  if (!r.searchStream) return "";
  const item = `/{region}/${r.name}/search`;
  return `  /** Streamed ${singular(r.name)} search: NDJSON chunks (local DB first, then Wargaming). */
  searchStream(
    q: string,
    options?: SearchStreamOptions,
  ): AsyncGenerator<SearchChunk<SearchItemOf<"${item}">>>;`;
}

function searchStreamAssign(r: Resource): string {
  if (!r.searchStream) return "";
  const item = `/{region}/${r.name}/search`;
  return `    ns.searchStream = (q, options) =>
      ndjsonSearch<SearchItemOf<"${item}">>(
        this.baseUrl,
        this.region,
        this.fetchImpl,
        this.headers,
        "${r.name}",
        q,
        options?.signal,
      );`;
}

// ── og prefix tree ───────────────────────────────────────────────────────────

type OgResource = {
  name: string;
  key: string;
  rootPath: string; // /og/{region}/{res}/{key}
  methods: { ep: Endpoint; name: string }[]; // namespace methods (compare, …)
};

function ogResources(b: Buckets): OgResource[] {
  const out: OgResource[] = [];
  for (const [name, eps] of b.og) {
    let rootPath = "";
    let key = "";
    const methods: { ep: Endpoint; name: string }[] = [];
    for (const ep of eps) {
      const afterRes = segmentsOf(ep.path).slice(3); // after og/{region}/{res}
      if (afterRes.length === 1 && isParam(afterRes[0])) {
        rootPath = ep.path;
        key = afterRes[0].slice(1, -1);
      } else if (afterRes.some(isParam)) {
        // A parameter past the resource key has no place in this model, and
        // camel-casing it would emit `{id}Team{teamId}` as a method name: not
        // an identifier, so the generated file would not parse. Loud rather
        // than silent, per the denylist rule.
        console.warn(
          `  UNMAPPED (og sub-resource with its own key): ${ep.path}`,
        );
      } else {
        methods.push({ ep, name: camel(afterRes) });
      }
    }
    if (rootPath) out.push({ name, key, rootPath, methods });
  }
  return out.sort((a, z) => a.name.localeCompare(z.name));
}

function ogNamespaceType(r: OgResource): string {
  const members = r.methods.map(({ ep, name }) => {
    const q = qsig(ep);
    return `  ${name}(${q.typed}): RequestHandle<unknown>;`;
  });
  const callable = `(${r.key}: string) => RequestHandle<unknown>`;
  return members.length
    ? `type Og${cap(r.name)} = (${callable}) & {\n${members.join("\n")}\n};`
    : `type Og${cap(r.name)} = ${callable};`;
}

function ogNamespaceGetter(r: OgResource): string {
  const root = `(${r.key}: string) =>
      handle(
        buildUrl(this.baseUrl, "${r.rootPath}", { region: this.region as ServedRegion, ${r.key} }),
        () =>
          this.api.GET("${r.rootPath}", {
            params: { path: { region: this.region as ServedRegion, ${r.key} } },
          }),
      )`;
  if (!r.methods.length) {
    return `  get ${r.name}(): Og${cap(r.name)} {
    return ${root};
  }`;
  }
  const assigns = r.methods
    .map(({ ep, name }) => emitNamespaceAssign(ep, name))
    .join("\n");
  return `  get ${r.name}(): Og${cap(r.name)} {
    const ns = (${root}) as Og${cap(r.name)};
${assigns}
    return ns;
  }`;
}

// ── render ───────────────────────────────────────────────────────────────────

const get = (m: Map<string, string[]>, k: string, sep = "\n\n") => (m.get(k) ?? []).join(sep);
const nonEmpty = (...p: string[]) => p.filter(Boolean);

function renderInstanceClass(r: Resource, b: Buckets): string {
  return `/** A single ${singular(r.name)}: unicum.eu.${r.name}("..."). */
class ${r.client} {
  constructor(
    private readonly api: ApiClient,
    private readonly baseUrl: string,
    private readonly region: Region,
    private readonly ${r.key}: string,
  ) {}

${get(b.instance, r.name)}${instanceLive(r)}
}`;
}

function renderNamespaceType(r: Resource, b: Buckets): string {
  const members = nonEmpty(get(b.nsMember, r.name, "\n"), searchStreamMember(r)).join("\n");
  return `type ${cap(r.name)}Namespace = ((${r.key}: string) => ${r.client}) & {
${members}
};`;
}

function renderNamespaceGetter(r: Resource, b: Buckets): string {
  const assigns = nonEmpty(get(b.nsAssign, r.name, "\n"), searchStreamAssign(r)).join("\n");
  return `  get ${r.name}(): ${cap(r.name)}Namespace {
    const ns = ((${r.key}: string) =>
      new ${r.client}(this.api, this.baseUrl, this.region, ${r.key})) as ${cap(r.name)}Namespace;
${assigns}
    return ns;
  }`;
}

function renderRegionNamespaceType(ns: RegionNamespace, b: Buckets): string {
  const online = ns.online
    ? `  /** Live count of players online for this region (SSE). Browser-only. */
  ${ONLINE_METHOD}(
    onData: (payload: OnlinePayload) => void,
    onError?: (error: Event) => void,
  ): Unsubscribe;`
    : "";
  const members = nonEmpty(get(b.nsMember, ns.name, "\n"), online).join("\n");
  return `type ${cap(ns.name)}Namespace = {\n${members}\n};`;
}

function renderRegionNamespaceGetter(ns: RegionNamespace, b: Buckets): string {
  const online = ns.online
    ? `    ns.${ONLINE_METHOD} = (onData, onError) =>
      subscribeServerOnline(this.baseUrl, this.region, onData, onError);`
    : "";
  const assigns = nonEmpty(get(b.nsAssign, ns.name, "\n"), online).join("\n");
  return `  /** ${ns.doc} */
  get ${ns.name}(): ${cap(ns.name)}Namespace {
    const ns = {} as ${cap(ns.name)}Namespace;
${assigns}
    return ns;
  }`;
}

function renderGlobalInstanceClass(g: Global, b: Buckets): string {
  return `/** A single ${singular(g.name)} entry: unicum.${g.name}("..."). */
class ${g.client} {
  constructor(
    private readonly api: ApiClient,
    private readonly baseUrl: string,
    private readonly ${g.key}: string,
  ) {}

${get(b.instance, g.name)}
}`;
}

function renderGlobalType(g: Global, b: Buckets): string {
  const live = g.live
      ? `  /** Currently-live tracked streamers across all regions, over SSE. Browser-only. */
  ${LIVE_METHOD}(
    onData: (streamers: LiveStreamer[]) => void,
    onError?: (error: Event) => void,
  ): Unsubscribe;`
      : "";
  const members = nonEmpty(get(b.nsMember, g.name, "\n"), live).join("\n");
  const shape = `{\n${members}\n}`;
  return g.key
    ? `type ${cap(g.name)}Namespace = ((${g.key}: string) => ${g.client}) & ${shape};`
    : `type ${cap(g.name)}Namespace = ${shape};`;
}

function renderGlobalGetter(g: (typeof GLOBALS)[number], b: Buckets): string {
  const live = g.live
      ? `    ns.${LIVE_METHOD} = (onData, onError) =>
      subscribeStreamersLive(this.baseUrl, onData, onError);`
      : "";
  const assigns = nonEmpty(get(b.nsAssign, g.name, "\n"), live).join("\n");
  const seed = g.key
    ? `((${g.key}: string) =>
      new ${g.client}(this.api, this.baseUrl, ${g.key})) as ${cap(g.name)}Namespace`
    : `{} as ${cap(g.name)}Namespace`;
  return `  /** Global (not region-scoped) ${g.name}. */
  get ${g.name}(): ${cap(g.name)}Namespace {
    const ns = ${seed};
${assigns}
    return ns;
  }`;
}

function renderRegionGetters(): string {
  return servedRegionEntries()
    .map(
      ([k, v]) => `  /** The ${String(v).toUpperCase()} region. */
  get ${v}(): RegionClient {
    return this.region(Region.${k});
  }`,
    )
    .join("\n");
}

function render(b: Buckets): string {
  const ogRes = ogResources(b);
  const hasOg = ogRes.length > 0;

  const instanceClasses = [
    ...RESOURCES.map((r) => renderInstanceClass(r, b)),
    ...GLOBALS.filter((g) => g.key).map((g) => renderGlobalInstanceClass(g, b)),
  ].join("\n\n");
  const namespaceTypes = RESOURCES.map((r) => renderNamespaceType(r, b)).join("\n\n");
  const namespaceGetters = RESOURCES.map((r) => renderNamespaceGetter(r, b)).join("\n\n");
  const regionNamespaceTypes = REGION_NAMESPACES.map((n) =>
    renderRegionNamespaceType(n, b),
  ).join("\n\n");
  const regionNamespaceGetters = REGION_NAMESPACES.map((n) =>
    renderRegionNamespaceGetter(n, b),
  ).join("\n\n");
  const globalTypes = GLOBALS.map((g) => renderGlobalType(g, b)).join("\n\n");
  const globalGetters = GLOBALS.map((g) => renderGlobalGetter(g, b)).join("\n\n");

  const ogBlock = hasOg
    ? `
${ogRes.map(ogNamespaceType).join("\n\n")}

/** The \`/og/{region}/…\` image cards, mirroring the entity paths: their \`.url()\`
 * is the stable PNG URL (used for og:image / embeds; not meant to be awaited). */
class OgRegionClient {
  constructor(
    private readonly api: ApiClient,
    private readonly baseUrl: string,
    private readonly region: Region,
  ) {}

${ogRes.map(ogNamespaceGetter).join("\n\n")}
}

class OgClient {
  constructor(
    private readonly api: ApiClient,
    private readonly baseUrl: string,
  ) {}

  region(region: Region): OgRegionClient {
    return new OgRegionClient(this.api, this.baseUrl, region);
  }
${servedRegionEntries()
  .map(([k, v]) => `  get ${v}(): OgRegionClient {\n    return this.region(Region.${k});\n  }`)
  .join("\n")}
}
`
    : "";

  const ogGetter = hasOg
    ? `
  /** OG image cards: unicum.og.eu.players("Animal").url() → /og/eu/players/Animal. */
  get og(): OgClient {
    return new OgClient(this.api, this.baseUrl);
  }
`
    : "";

  return `// AUTO-GENERATED by scripts/generate-client.ts — do not edit.
// Run "pnpm --filter @unicum.gg/sdk generate" to refresh from the OpenAPI spec.
import { Region, type ServedRegion } from "@unicum.gg/wargaming";
import createClient from "openapi-fetch";
import type { paths } from "./schema";
import {
  type ApiClient,
  type BodyOf,
  type Data,
  type LiveStreamer,
  type LiveUpdate,
  ndjsonSearch,
  type PostData,
  type QueryOf,
  type RequestHandle,
  type SearchChunk,
  type SearchItemOf,
  type SearchStreamOptions,
  subscribeClanLive,
  subscribePlayerLive,
  subscribeServerOnline,
  subscribeStreamersLive,
  type Unsubscribe,
  type OnlinePayload,
  type UnicumOptions,
  UNICUM_API_URL,
  buildUrl,
  handle,
} from "../runtime";

${instanceClasses}

${namespaceTypes}

${regionNamespaceTypes}

/** Every resource scoped to one region: unicum.eu, unicum.region("na"). */
class RegionClient {
  constructor(
    private readonly api: ApiClient,
    private readonly baseUrl: string,
    private readonly fetchImpl: typeof fetch,
    private readonly headers: Record<string, string> | undefined,
    readonly region: Region,
  ) {}

${namespaceGetters}

${b.region.join("\n\n")}

${regionNamespaceGetters}
}
${ogBlock}
${globalTypes}

/**
 * A fluent, typed client for the unicum.gg public API.
 *
 *   const unicum = new Unicum();
 *   const { clan, ratings } = await unicum.eu.clans("FAME").overview();
 *   const top = await unicum.eu.players.top({ metric: "wnx" });
 *   const stop = unicum.eu.clans("FAME").live(() => refetch()); // SSE
 */
export class Unicum {
  private readonly api: ApiClient;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly headers: Record<string, string> | undefined;

  constructor(options: UnicumOptions = {}) {
    this.baseUrl = options.baseUrl ?? UNICUM_API_URL;
    this.fetchImpl = options.fetch ?? fetch;
    this.headers = options.headers;
    this.api = createClient<paths>({
      baseUrl: this.baseUrl,
      fetch: options.fetch,
      headers: options.headers,
      // Array query params serialize as CSV (?names=a,b), matching the routes.
      querySerializer: { array: { style: "form", explode: false } },
    });
  }

  /** Scope to a region dynamically. */
  region(region: Region): RegionClient {
    return new RegionClient(this.api, this.baseUrl, this.fetchImpl, this.headers, region);
  }
${renderRegionGetters()}

${b.root.join("\n\n")}
${ogGetter}
${globalGetters}
}
`;
}

async function main() {
  const endpoints = await loadEndpoints();
  const b = bucketize(endpoints);

  await mkdir(new URL(".", OUT), { recursive: true });
  await writeFile(OUT, render(b));

  const generated =
    endpoints.length - b.excluded.length - b.unmapped.length;
  console.log(`Generated ${generated}/${endpoints.length} documented endpoints into generated/client.ts`);
  for (const e of b.excluded) console.log(`  excluded (${e.reason}): ${e.path}`);
  if (b.unmapped.length) {
    console.warn(`  ⚠ UNMAPPED (no rule, not generated): ${b.unmapped.join(", ")}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
