// Pure: every import here is a TYPE, so nothing in this file loads `env` or
// opens a pool and its test needs neither. That is deliberate, the ordering
// below is the kind of thing an insert cannot report on, since a table answers
// the same whatever order it was given, so it has to be covered by a unit test
// or not at all.
import type { NewTankSnapshot } from "@unicum.gg/shared";
import type { TankStats } from "@unicum.gg/core/wargaming/wot/tanks";

function tankSnapshotFromStats(playerId: number, t: TankStats): NewTankSnapshot {
  const a = t.all;
  return {
    playerId,
    tankId: t.tank_id,
    battles: a.battles,
    wins: a.wins,
    damageDealt: a.damage_dealt,
    spotted: a.spotted,
    frags: a.frags,
    droppedCapturePoints: a.dropped_capture_points,
    radioAssistedDamage: a.radio_assisted_damage,
    trackAssistedDamage: a.track_assisted_damage,
    xp: a.xp,
    markOfMastery: t.mark_of_mastery,
    marksOnGun: t.marks_on_gun ?? null,
    markPercent: t.mark_percent ?? null,
    survivedBattles: a.survived_battles ?? null,
    hits: a.hits ?? null,
    shots: a.shots ?? null,
    piercings: a.piercings ?? null,
    // WG only exposes the per-battle average; store the cumulative total so it
    // aggregates like the other counters.
    damageBlocked:
      a.avg_damage_blocked != null
        ? Math.round(a.avg_damage_blocked * a.battles)
        : null,
    damageReceived: a.damage_received ?? null,
    capturePoints: a.capture_points ?? null,
    draws: a.draws ?? null,
    stunNumber: a.stun_number ?? null,
    stunAssistedDamage: a.stun_assisted_damage ?? null,
    // A ratio, not a counter: stored as WG reports it (see the schema).
    tankingFactor: a.tanking_factor ?? null,
    maxXp: t.max_xp ?? null,
    maxFrags: t.max_frags ?? null,
  };
}

/**
 * The rows one snapshot writes, filtered and **ordered by the primary key**.
 *
 * Pure, and its own function so the ordering can be tested without a database,
 * which is the half that is easy to lose: an insert answers the same whatever
 * order it is given, so nothing else would notice if the sort went away.
 *
 * **Why the order matters.** The primary key is `(player_id, tank_id, battles)`
 * and every hot read of this table walks it: the marks carry-forward, the
 * per-tank stats read and the profile's initial read all ask for
 * `distinct on (tank_id) ... order by tank_id, ...`. Wargaming returns a garage
 * in no particular order, so each batch used to land physically scrambled
 * against the way it would be read, for good.
 *
 * Measured on 2027-01-02, 40 players of 400 vehicles each, the same query:
 * **31 pages read when inserted in Wargaming's order against 14 when sorted**,
 * a factor of 2.2, and that is a floor (the test wrote each table in one
 * statement, where production interleaves one batch per player over time).
 *
 * It is the flow half of the same problem `drizzle/0188` measured on the stock:
 * reordering the heap repairs the rows already written, and this keeps the new
 * ones from arriving scrambled in the first place. A row's contents do not
 * change, so no reader can tell the difference.
 */
export function tankSnapshotRows(
  playerId: number,
  tanks: TankStats[],
): NewTankSnapshot[] {
  return tanks
    .filter((t) => t.all.battles > 0)
    .map((t) => tankSnapshotFromStats(playerId, t))
    .sort((a, b) => a.tankId - b.tankId);
}
