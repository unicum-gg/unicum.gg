import type { VehicleMeta } from "./meta";

/**
 * URL slug for a tank, derived from its short name. Lowercased, accents
 * stripped, every run of non-alphanumerics collapsed to a single hyphen.
 * "IS-7" -> "is-7", "Obj. 140" -> "obj-140", "Löwe" -> "lowe", "T-34-85" ->
 * "t-34-85". Not guaranteed unique on its own; `buildTankSlugIndex` resolves
 * collisions by appending the tank id.
 */
export function slugifyTank(shortName: string): string {
  return shortName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

/** The item type of a vehicle in an int compact descriptor. */
const VEHICLE_ITEM_TYPE = 1;

/**
 * Whether a URL segment could be a tank id, as the World of Tanks mod links
 * them (`/eu/tanks/42241`).
 *
 * A tank id is an int compact descriptor: the item type in the low four bits,
 * the nation in the next four, the vehicle's own id above them, and the type of
 * a vehicle is always 1. So 42241 (`0xA501`) is shaped like one and 720
 * (`0x2D0`) is not, which is what lets `/eu/tanks/720` be the Object 720's slug
 * rather than an id no vehicle answers to. Read by the proxy, which must decide
 * without the catalogue, and by `buildTankSlugIndex`, which keeps every slug
 * from passing it.
 */
export function looksLikeTankId(segment: string): boolean {
  return /^\d+$/.test(segment) && (Number(segment) & 0x0f) === VEHICLE_ITEM_TYPE;
}

export type TankSlugIndex = {
  slugToId: Map<string, number>;
  idToSlug: Map<number, string>;
};

/**
 * Build a bidirectional slug<->tank_id index from the vehicle catalogue.
 * A base slug that maps to a single tank keeps the clean form ("is-7"); when
 * several tanks slugify to the same base (rare, e.g. re-added/event variants)
 * every colliding tank gets the id appended ("is-7-5137") so the mapping stays
 * unique and stable.
 *
 * A slug never looks like a tank id (`looksLikeTankId`), because the proxy
 * sends every such URL to the id redirect and the page behind the slug could
 * never be reached. A name with no Latin alphanumerics at all (Бунтарь) takes
 * `tank-<id>` rather than the bare id, which redirected to itself, and an
 * all-digit name that happens to be shaped like an id takes the id suffix a
 * collision would give it. An all-digit name that is not shaped like one keeps
 * its digits: `/eu/tanks/720` and `/eu/tanks/121` are the readable form.
 *
 * Hidden vehicles get no slug at all: they are not vehicles, so a URL pointing
 * at one would resolve to a page with nothing behind it.
 */
export function buildTankSlugIndex(
  encyclopedia: Record<string, VehicleMeta>,
): TankSlugIndex {
  // Group tank ids by their base slug so we can detect collisions.
  const byBase = new Map<string, number[]>();
  for (const [idStr, meta] of Object.entries(encyclopedia)) {
    if (meta.isHidden) continue;
    const id = Number(idStr);
    const named = slugifyTank(meta.shortName);
    const base = !named
      ? `tank-${id}`
      : looksLikeTankId(named)
        ? `${named}-${id}`
        : named;
    const list = byBase.get(base);
    if (list) list.push(id);
    else byBase.set(base, [id]);
  }

  const slugToId = new Map<string, number>();
  const idToSlug = new Map<number, string>();
  for (const [base, ids] of byBase) {
    if (ids.length === 1) {
      const id = ids[0];
      slugToId.set(base, id);
      idToSlug.set(id, base);
      continue;
    }
    // Deterministic: sort so the layout does not depend on Object key order.
    for (const id of [...ids].sort((a, b) => a - b)) {
      const slug = `${base}-${id}`;
      slugToId.set(slug, id);
      idToSlug.set(id, slug);
    }
  }
  return { slugToId, idToSlug };
}
