import type { Region } from "@unicum.gg/wargaming";

/**
 * One prepared statement per region, built on first use and kept for the life of
 * the process.
 *
 * **What this is for.** Every table in this schema exists once per region (see
 * the factory pattern in `db/schema`), so a query cannot be prepared once at
 * module scope: it has to be prepared once PER REGION, and the name Postgres
 * knows it by has to differ between them. This holds that map so each caller
 * does not keep its own.
 *
 * **Why prepare at all**, measured on 2027-01-02 against production: the same
 * query run 120 times costs 2.189ms each rebuilt and 1.424ms prepared, so
 * **0.765ms less per call**, six alternated pairs favourable out of six. A small
 * three-column query gains nearly as much (0.661ms, four pairs of six), which is
 * the useful part of the reading: generating the SQL text is only 0.027ms for
 * that one against 0.112ms for a ten-column one, so the saving is NOT the text.
 * It is the fixed cost around every call, `_prepare`, `prepareTyping`, and the
 * `startActiveSpan` wrappers that the CPU profile of a clan render found in
 * nearly every drizzle stack. That profile attributed 9.1% of the render to
 * drizzle, and a profile render issues 14 builder statements, so this is worth
 * 9 to 11ms of the 61 to 70ms such a render costs.
 *
 * **It does not conflict with `prepare: false` on the pool.** That setting is
 * about server-side prepared statements, which PgBouncer in transaction mode
 * cannot carry across; what is saved here is on the JavaScript side, which is
 * why the measurement above holds with it switched off.
 *
 * **Never invalidated**, unlike `createRegionCache` beside it: a prepared
 * statement is the same query for the life of the process, and the rows it reads
 * are whatever the database holds when it runs.
 *
 * ```ts
 * const snapshots = perRegion((region) =>
 *   db.select(columns).from(tankSnapshotsByRegion[region])
 *     .where(eq(tankSnapshotsByRegion[region].playerId, sql.placeholder("playerId")))
 *     .prepare(`rh_snapshots_${region}`),
 * );
 * // then: await snapshots(region).execute({ playerId })
 * ```
 *
 * The name must carry the region, since Postgres keys prepared statements by
 * name per session and two regions would otherwise collide on the first one
 * prepared.
 */
export function perRegion<T>(build: (region: Region) => T): (region: Region) => T {
  const byRegion = new Map<Region, T>();
  return (region: Region): T => {
    const held = byRegion.get(region);
    if (held !== undefined) return held;
    const made = build(region);
    byRegion.set(region, made);
    return made;
  };
}

/**
 * One prepared statement for a table that is NOT per region, built on first use.
 *
 * `loadout_privacy`, `user`, `subscription` and the other global tables exist
 * once, so they need no map; this is here so such a caller does not reach for
 * `perRegion` and ignore the argument, and so preparation stays lazy. Doing it
 * at module scope would work, since `.prepare()` opens nothing, but it would put
 * the cost on every process that imports the module without ever reading that
 * table.
 */
export function prepared<T>(build: () => T): () => T {
  let held: T | undefined;
  let built = false;
  return (): T => {
    if (!built) {
      held = build();
      built = true;
    }
    return held as T;
  };
}
