/**
 * The tanks board's rows as the API hands them over, from what Postgres
 * answered: pure, so the conversion is tested without a database.
 */

export type TanksBoardRow = {
  account_id: number;
  nickname: string;
  clan_tag: string | null;
  clan_color: string | null;
  battles: number;
  wn7: number | null;
  wn8: number | null;
  wnx: number | null;
  pr: number | null;
  wtr: number | null;
  wn7_30d: number | null;
  wn8_30d: number | null;
  wnx_30d: number | null;
  battles_30d: number | null;
  /** Tanks played across every tier. */
  tanks: number;
  /** The per-tier tally, index `i` holding tier `i + 1`. */
  tanks_by_tier: number[];
  /**
   * Tanks the account HOLDS, from its verified garage (`*_player_garage`),
   * null for an account that never signed in nor ran the mod. Not what the
   * board ranks on: it exists for a few hundred accounts.
   */
  garage: number | null;
  /** The newest confirmation behind `garage`. */
  garage_verified_at: Date | null;
  /** When the tanks were read. */
  measured_at: Date;
  languages: string[];
};

export type RawTanksBoardRow = Omit<
  TanksBoardRow,
  | "account_id"
  | "garage"
  | "garage_verified_at"
  | "measured_at"
  | "tanks_by_tier"
  | "languages"
> & {
  account_id: number | string;
  tanks_by_tier: number[] | null;
  measured_at: Date | string;
  languages: string[] | null;
};

/** One account's verified garage, as the board's second query answers it. */
export type RawGarageRow = {
  account_id: number | string;
  garage: number;
  verified_at: Date | string;
};

export type VerifiedGarage = { garage: number; at: Date };

/** The verified garages keyed by account. Postgres hands a bigint back as a
 * string, so the key is normalised here or the lookup would never match. */
export function garagesByAccount(found: RawGarageRow[]): Map<number, VerifiedGarage> {
  return new Map(
    found.map((g) => [
      Number(g.account_id),
      { garage: Number(g.garage), at: new Date(g.verified_at) },
    ]),
  );
}

function numberOrNull(value: number | string | null): number | null {
  return value == null ? null : Number(value);
}

/**
 * One board row. An account with no verified garage carries null for both
 * garage fields, which reads as "unverified" rather than as an empty garage.
 */
export function toTanksBoardRow(
  r: RawTanksBoardRow,
  garages: Map<number, VerifiedGarage>,
): TanksBoardRow {
  const id = Number(r.account_id);
  const g = garages.get(id);
  return {
    account_id: id,
    nickname: r.nickname,
    clan_tag: r.clan_tag,
    clan_color: r.clan_color,
    battles: Number(r.battles),
    wn7: numberOrNull(r.wn7),
    wn8: numberOrNull(r.wn8),
    wnx: numberOrNull(r.wnx),
    pr: numberOrNull(r.pr),
    wtr: numberOrNull(r.wtr),
    wn7_30d: numberOrNull(r.wn7_30d),
    wn8_30d: numberOrNull(r.wn8_30d),
    wnx_30d: numberOrNull(r.wnx_30d),
    battles_30d: numberOrNull(r.battles_30d),
    tanks: Number(r.tanks),
    tanks_by_tier: r.tanks_by_tier ?? [],
    garage: g?.garage ?? null,
    garage_verified_at: g?.at ?? null,
    measured_at: new Date(r.measured_at),
    languages: r.languages ?? [],
  };
}

/**
 * The Redis key one board is held under: every parameter that changes its
 * rows, plus a version to bump when the row shape changes, since a cached
 * payload of another shape would be served as-is.
 */
export function tanksBoardCacheKey(
  region: string,
  {
    sort = "total",
    language = null,
    strict = false,
    limit,
  }: { sort?: string; language?: string | null; strict?: boolean; limit: number },
): string {
  return `tanks-board:v1:${region}:${sort}:${language ?? "all"}${strict ? "!" : ""}:${limit}`;
}

/** The board's surroundings once read back from Redis, where its two dates
 * travelled as strings. */
export function reviveTanksCoverageDates<T extends { newest: unknown; oldest: unknown }>(
  coverage: T,
): Omit<T, "newest" | "oldest"> & { newest: Date | null; oldest: Date | null } {
  const at = (v: unknown) => (v == null ? null : new Date(v as string | Date));
  return { ...coverage, newest: at(coverage.newest), oldest: at(coverage.oldest) };
}
