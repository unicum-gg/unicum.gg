import { sql, type SQL } from "drizzle-orm";
import {
  FIT_ACTIVITY_SPREAD,
  FIT_UNKNOWN,
  FIT_LEVEL_SPREAD_ABOVE,
  FIT_LEVEL_SPREAD_BELOW,
  FIT_LEVEL_TARGET,
  FIT_WEIGHT_ACTIVITY,
  FIT_WEIGHT_LANGUAGE,
  FIT_WEIGHT_LEVEL,
} from "@unicum.gg/shared";

/** A player's rating and a clan's, as SQL, either of which may be null. */
export type LevelPair = { player: SQL; clan: SQL };

/** The two sides of one pairing, each as SQL: a bind for the side the reader
 * named, a column for the side being ranked. The level is keyed by side rather
 * than by position because it is not symmetric. */
export type FitInputs = {
  level: { career: LevelPair; recent: LevelPair | null };
  rhythm: [SQL, SQL];
  languages: [SQL, SQL];
};

/**
 * Closeness of two positive figures on a log scale, 1 when equal, falling as a
 * Gaussian of the log ratio, the same in either direction. The rhythm's.
 */
function closeness(a: SQL, b: SQL, spread: number): SQL {
  const denominator = 2 * spread * spread;
  // Floored at -50 before `exp`: Postgres raises "value out of range:
  // underflow" rather than answering 0 for a pairing far enough apart (a
  // 3800 clan against a 600 player), and e^-50 is 0 to every digit we show.
  return sql`(CASE WHEN ${a} > 0 AND ${b} > 0
    THEN exp(GREATEST(-50::float8,
      -power(ln((${a})::float8 / (${b})::float8), 2) / ${denominator}::float8))
    ELSE 0 END)`;
}

/**
 * How close a player's rating is to what a clan recruits for: a target
 * `FIT_LEVEL_TARGET` above the clan's median, falling as a Gaussian of the log
 * ratio, twice as fast below it as above. Not symmetric on purpose, unlike the
 * rhythm: a recruiter wants players a little stronger than the members they
 * have, and one well above them still lifts the clan where one below does not.
 * It is the one function of (player, clan) both boards read, so from the
 * finder's side a player's best clans sit a little below them, which is the
 * same pairing seen from the clan that would take them.
 */
function levelCloseness({ player, clan }: LevelPair): SQL {
  const target = sql`((${clan})::float8 * ${FIT_LEVEL_TARGET}::float8)`;
  const spread = sql`(CASE WHEN (${player})::float8 < ${target}
    THEN ${FIT_LEVEL_SPREAD_BELOW}::float8 ELSE ${FIT_LEVEL_SPREAD_ABOVE}::float8 END)`;
  return sql`(CASE WHEN ${player} > 0 AND ${clan} > 0
    THEN exp(GREATEST(-50::float8,
      -power(ln((${player})::float8 / ${target}), 2) / (2 * power(${spread}, 2))))
    ELSE 0 END)`;
}

/**
 * The level of a pairing: the career closeness alone, or with both 30-day
 * figures known its geometric mean with the 30-day one. The career is the
 * player a clan gets over time, the month is the player they get now, and a
 * mean that multiplies means neither can carry the other: one good month on a
 * 2,000 career (3,690 against a 3,650 clan) scored 98 on the month alone.
 */
function levelFit({ career, recent }: FitInputs["level"]): SQL {
  const careerFit = levelCloseness(career);
  if (!recent) return careerFit;
  return sql`(CASE WHEN ${recent.player} IS NOT NULL AND ${recent.clan} IS NOT NULL
    THEN sqrt(${careerFit} * ${levelCloseness(recent)})
    ELSE ${careerFit} END)`;
}

/**
 * The fit of a pairing, as four columns named `fit_level`, `fit_activity`,
 * `fit_language` and `fit_score`.
 *
 * The level MULTIPLIES the rest rather than adding to it. Added, it let a clan
 * of 900 score 30 for a player of 5,000 on rhythm and language alone, and fill
 * the top of a unicum's list with clans nobody would send him to; multiplied, a
 * clan far from the player's level scores near nothing whatever else matches,
 * and a perfect match on all three is still 100. The one definition of the score: both the
 * clan finder and the clanless board select it, so a player ranked 87 for a
 * clan reads 87 on the clan's side too.
 */
export function fitColumns({ level, rhythm, languages }: FitInputs): SQL {
  const levelScore = levelFit(level);
  // A subject whose thirty days we never measured (an account not snapshotted
  // inside the window) is neither in rhythm nor out of it, like an unknown
  // language. A measured zero is still a zero: that player does not play.
  const activityFit = sql`(CASE WHEN ${rhythm[0]} IS NULL
    THEN ${FIT_UNKNOWN}::float8
    ELSE ${closeness(rhythm[0], rhythm[1], FIT_ACTIVITY_SPREAD)} END)`;
  const languageFit = sql`(CASE
    WHEN cardinality(${languages[0]}) = 0 OR cardinality(${languages[1]}) = 0
      THEN ${FIT_UNKNOWN}::float8
    WHEN ${languages[0]} && ${languages[1]} THEN 1::float8
    ELSE 0::float8 END)`;
  return sql`
    ${levelScore} AS fit_level,
    ${activityFit} AS fit_activity,
    ${languageFit} AS fit_language,
    round(100 * ${levelScore} * (
      ${FIT_WEIGHT_LEVEL}::float8
      + ${FIT_WEIGHT_ACTIVITY}::float8 * ${activityFit}
      + ${FIT_WEIGHT_LANGUAGE}::float8 * ${languageFit}
    ))::int AS fit_score`;
}

/** A text array as one bind per element, for the reason
 * `recomputeMarksLanguages` documents: drizzle spreads a JS array into a
 * parameter list. */
export function textArray(values: string[]): SQL {
  if (values.length === 0) return sql`ARRAY[]::text[]`;
  return sql`ARRAY[${sql.join(
    values.map((v) => sql`${v}`),
    sql`, `,
  )}]::text[]`;
}

export type FitColumnsRow = {
  fit_level: number | null;
  fit_activity: number | null;
  fit_language: number | null;
  fit_score: number | null;
};

export function readFit(row: FitColumnsRow) {
  if (row.fit_score == null) return null;
  return {
    score: Number(row.fit_score),
    level: Number(row.fit_level),
    activity: Number(row.fit_activity),
    language: Number(row.fit_language),
  };
}
