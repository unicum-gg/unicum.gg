// What a recording's recorder scored, written on one side and ranked on the
// other. BOTH halves live here on purpose: they are the same four figures, so a
// change to one that the other does not follow would leave the catalogue
// ranking on a column nobody fills, or filling a column nobody ranks on.
//
// Its own module, and a light one on purpose: `catalog.ts` beside it imports the
// database, so a unit test cannot load that file without `env.ts` refusing to
// validate. This half is a pure mapping from an order to a column, which is
// exactly the kind of decision the Tests section says to pull out.
import { sql, type SQL } from "drizzle-orm";
import { BattleCatalogSort } from "@unicum.gg/shared/players/battle-filters";

/**
 * The recorder's score for this order, read off the recording's own columns.
 *
 * The stored twin of `score()` above: that one unpacks the battle's `vehicles`
 * per candidate, this one reads what `recordReplay` wrote there (see
 * `battleReplays.leadDamage`), which is why the lateral is now only opened by a
 * filter that narrows ON a line.
 *
 * `coalesce` rather than a bare column, and it is not cosmetic: `ORDER BY x
 * DESC` is `DESC NULLS FIRST` in Postgres, so a recording written before its
 * battle, whose columns stay null until the backfill reaches it, would lead
 * every score-ranked page instead of trailing it.
 *
 * The orders that rank the recording itself never reach here; `catalogBattles`
 * answers those with `started_at`, `rr.views` or `rr.downloads`. Damage is the
 * default because it is also what breaks their ties.
 */
export function storedScoreColumn(sort: BattleCatalogSort): SQL {
  const column = (name: string) => sql`coalesce(rr.${sql.raw(name)}, 0)`;
  switch (sort) {
    case BattleCatalogSort.Xp:
      return column("lead_xp");
    case BattleCatalogSort.Kills:
      return column("lead_kills");
    case BattleCatalogSort.Assist:
      return column("lead_assist");
    default:
      return column("lead_damage");
  }
}

/**
 * The four scores, aggregated off a battle's unpacked `vehicles`, for the write
 * that puts them on the recording (`recordReplay`).
 *
 * `max` per column, which is what the catalogue's lateral used to compute per
 * order: a respawn mode (Frontline) gives one account several lines, each order
 * ranks on its own maximum, and the columns therefore need not name the same
 * line. Taking the first line instead would under-report every respawn battle,
 * invisibly, since the figure is plausible either way.
 *
 * Assistance is what the post-battle panel calls assisted damage: spotting,
 * tracking and stunning together, summed BEFORE the max, so the best line is
 * the best total rather than the best of any one of the three.
 *
 * `line` is the lateral alias the caller unpacked the vehicles under.
 */
export function recorderScoreAggregates(line = "v"): SQL {
  const v = sql.raw(line);
  const num = (name: string) => sql`coalesce((${v}->>${name})::int, 0)`;
  return sql`max(${num("damage")}) AS damage, max(${num("xp")}) AS xp,
           max(${num("kills")}) AS kills,
           max(${num("radio")} + ${num("track")} + ${num("stun")}) AS assist`;
}
