import {
  activeLayout,
  minimapIndex,
  readCaptures,
  readLoadouts,
  readMotion,
  readReplay,
  replayClockOffset,
  type ChatLine,
  type ReplayLoadout,
  unseenShotEnd,
} from "@unicum.gg/shared";
import type { replayBattle } from "@unicum.gg/core/battles/replays";
import type { z } from "zod";
import type { BattleReplayResponse } from "./schema.api";
import { TICKS } from "./ticks";
import { aimOf, everyNTicks, round1, thin } from "./tracks";

/**
 * The viewer's answer for one replay, decoded out of the file.
 *
 * Everything in it comes from the recording and the battle's own results,
 * neither of which ever changes, which is what lets the route keep it once
 * decoded. The map's picture and extent are NOT in it: they come from the
 * arena catalogue, which can change under a battle that does not, so the route
 * adds them to every answer instead of freezing them into the kept copy.
 */
export type ReplayView = Omit<
  z.infer<typeof BattleReplayResponse>,
  "mapImage" | "mapBounds" | "mapOverlay"
>;

/** Why there is nothing to draw, as the status the route answers with. */
export type ReplayViewError =
  | { error: "no_replay"; status: 404 }
  | { error: "unreadable_replay"; status: 422 };

type ReplayBattle = NonNullable<Awaited<ReturnType<typeof replayBattle>>>;

/**
 * The colour the game paints an ally's chat line, read off real replays.
 *
 * The line carries no team field: the client has already resolved the sides at
 * the moment it draws the message, and what it stores is the result. So the
 * colour IS the side, and a line in any other colour is somebody on the other
 * team. Compared against the one value rather than a list, so an unknown colour
 * reads as "not an ally" instead of silently becoming one.
 */
const ALLY_COLOUR = "#80D63A";

/** One vehicle's path, as `[clock ticks, x, z]`, and when it stopped living. */
type Track = {
  id: number;
  /** Which side it fought on, 0 when the results name none. */
  team: number;
  points: [number, number, number][];
  /**
   * The tick this vehicle was destroyed, or null if it survived.
   *
   * In the recording's clock, not the battle's: the two differ by the
   * countdown, about fifty seconds, so handing back the battle figure would
   * grey every wreck a minute early.
   */
  diedAt: number | null;
  /** Hit points at full, so a reader can turn the figures below into a share. */
  maxHealth: number;
  /**
   * Hit points over time, as `[clock ticks, hit points]`, one entry per change.
   *
   * It starts at full and only changes when the recording client was told it
   * had: a vehicle it loses sight of keeps the last value it heard, which is
   * why four of fourteen end above the health the results record. That is the
   * same fog of war the positions have, not a decoding error.
   */
  health: [number, number][];
  /** Where the gun points over time, as `[clock ticks, radians]`. */
  aim: [number, number][];
  /** Where it was while past the recorder's 565 m, as its minimap drew it. */
  far: [number, number, number][];
};

/**
 * Decode one replay into the viewer's answer, every `stride` ticks at most
 * (zero keeps every point, which is what the site's own viewer asks for).
 */
export async function decodeReplayView(
  battle: ReplayBattle,
  file: Uint8Array,
  stride: number,
): Promise<{ view: ReplayView } | ReplayViewError> {
  let motion;
  let loadouts: ReplayLoadout[] = [];
  let captures: ReturnType<typeof readCaptures> = { updates: [], captured: [] };
  try {
    const { stream } = await readReplay(file);
    if (stream.length === 0) {
      return { error: "no_replay", status: 404 };
    }
    motion = readMotion(stream);
    // A second walk over the same stream rather than another branch inside
    // `readMotion`. That function runs for every map that is drawn, and the
    // loadout lives in packets it has no other reason to look at; keeping them
    // apart means a reader who only wants the paths does not pay for the
    // crew, and the walk itself is a rounding error beside the decryption and
    // the inflate that had to happen first.
    loadouts = readLoadouts(stream);
    // The base captures, a walk of their own for the same reason.
    captures = readCaptures(stream);
  } catch {
    return { error: "unreadable_replay", status: 422 };
  }

  const built: { id: number; points: [number, number, number][]; last: number }[] =
    [];
  for (const track of motion.tracks) {
    const points = thin(track.points);
    if (points.length === 0) continue;
    built.push({
      id: track.id,
      points,
      last: points[points.length - 1][0] / TICKS,
    });
  }

  const offset = replayClockOffset(built, battle.vehicles);
  const died = new Map(
    battle.vehicles
      .filter((v) => v.died && v.lifeTime > 0)
      .map((v) => [v.id, v.lifeTime]),
  );

  const teams = new Map(battle.vehicles.map((v) => [v.id, v.team]));
  const health = new Map(motion.health.map((h) => [h.id, h.points]));
  const aims = new Map(motion.tracks.map((t) => [t.id, aimOf(t.hull, t.turret)]));
  const maxHealth = new Map(battle.vehicles.map((v) => [v.id, v.maxHealth]));
  // The minimap's far positions, by vehicle. A vehicle that never came within
  // 565 m of the recorder has nothing else, so it gets a track of its own.
  const farIndex = minimapIndex(
    motion.minimap,
    battle.vehicles.map((v) => v.id),
    motion.tracks.map((t) => ({ id: t.id, points: t.points })),
  );
  const far = new Map<number, [number, number, number][]>();
  if (farIndex) {
    for (const record of motion.minimap) {
      const id = farIndex.get(record.key);
      if (id === undefined) continue;
      const list = far.get(id) ?? [];
      list.push([Math.max(0, Math.round(record.at * TICKS)), record.x, record.z]);
      far.set(id, list);
    }
  }
  for (const id of far.keys()) {
    if (!built.some((track) => track.id === id)) built.push({ id, points: [], last: 0 });
  }
  const tracks: Track[] = built.map((track) => {
    const life = died.get(track.id);
    return {
      id: track.id,
      // Which side, so a reader can colour the dots without the battle's own
      // document. Zero when the results do not name one, which is a vehicle
      // we cannot put on a team rather than team zero.
      team: teams.get(track.id) ?? 0,
      points: everyNTicks(track.points, stride),
      diedAt:
        life !== undefined && offset !== null
          ? Math.round((life + offset) * TICKS)
          : null,
      maxHealth: maxHealth.get(track.id) ?? 0,
      health: (health.get(track.id) ?? []).map(
        ([at, hp]) => [Math.round(at * TICKS), hp] as [number, number],
      ),
      aim: aims.get(track.id) ?? [],
      far: everyNTicks(far.get(track.id) ?? [], stride),
    };
  });
  if (tracks.length === 0) {
    return { error: "no_replay", status: 404 };
  }

  // Matched by victim, and by time when a victim appears twice: a vehicle can
  // be reported at zero more than once, and the entry meant is the one next to
  // the death the results recorded.
  const byVictim = new Map<number, typeof motion.kills>();
  for (const kill of motion.kills) {
    const into = byVictim.get(kill.victim) ?? [];
    into.push(kill);
    byVictim.set(kill.victim, into);
  }
  const reasons = new Map(
    battle.vehicles.map((vehicle) => [vehicle.id, vehicle.deathReason]),
  );
  const deaths = tracks
    .filter((track) => track.diedAt !== null)
    .map((track) => {
      const when = (track.diedAt as number) / TICKS;
      const candidates = byVictim.get(track.id) ?? [];
      let best = null as (typeof motion.kills)[number] | null;
      for (const kill of candidates) {
        if (!best || Math.abs(kill.at - when) < Math.abs(best.at - when)) {
          best = kill;
        }
      }
      return {
        at: track.diedAt as number,
        victim: track.id,
        by: best?.by ?? null,
        damage: best?.damage ?? null,
        // The game's own code for how it died, which is what picks the
        // sentence: drowned, rammed, burned, shot.
        reason: reasons.get(track.id) ?? null,
      };
    })
    .sort((a, b) => a.at - b.at);

  return {
    view: {
      duration: Math.round(motion.duration),
      ticksPerSecond: TICKS,
      // When the countdown ends, in this same clock. Before it nothing moves,
      // so a reader of these tracks cannot tell a vehicle standing on its
      // spawn from one nobody can see: positions are only written down when
      // they change.
      startsAt: offset !== null ? Math.round(offset * TICKS) : 0,
      tracks,
      // The recorder's own view range as the server told them, on the same
      // clock. Before the countdown ends it can only be the first value.
      vision: motion.vision.map(
        ([at, radius]) => [Math.max(0, Math.round(at * TICKS)), radius] as [number, number],
      ),
      // When the recorder was spotted, on the same clock: each lit the game's
      // sixth sense for two seconds.
      observed: motion.observed.map((at) => Math.max(0, Math.round(at * TICKS))),
      // The recorder's own state, on the same clock: their rack (shells by
      // their place in it, which is the order the first full list arrives in
      // and the loadout's own), their modules and crew, their battle feed,
      // and what their commander could see of the vehicle they aimed at.
      ...recorderState(
        motion,
        TICKS,
        // The first loadout is the recorder's, which is whose rack the
        // stream's counts are.
        (activeLayout(loadouts[0]?.setups?.ammo)?.shells ?? []).map((shell) => shell.id),
      ),
      // Every hit this client heard about, with its author, on the same clock.
      hits: motion.hits.map(
        (hit) =>
          [Math.max(0, Math.round(hit.at * TICKS)), hit.by, hit.victim, hit.damage] as [
            number,
            number,
            number,
            number,
          ],
      ),
      // Every shell the recording saw fired, on the same clock as the tracks.
      shots: motion.shots.map((shot) => {
        const to = shot.to ?? unseenShotEnd(shot);
        return {
          at: Math.round(shot.at * TICKS),
          by: shot.by,
          from: [round1(shot.from.x), round1(shot.from.z)] as [number, number],
          to: [round1(to.x), round1(to.z)] as [number, number],
          endAt: shot.endAt === null ? null : Math.round(shot.endAt * TICKS),
          landed: shot.to !== null,
          victim: shot.victim,
          ricochet: shot.ricochet,
        };
      }),
      // What the player who recorded this had fitted, one entry per life.
      //
      // Flattened to the layout that was in USE. The client keeps two groups
      // of setups, each with its own spare layout, and a vehicle can be on its
      // second ammunition layout and its first equipment layout at the same
      // time; publishing both would describe a setup this battle never saw.
      // The garage page shows both deliberately, because there "what else is
      // configured" is a real question. Here it is not.
      //
      // Only ever the recorder's own. The server strips the devices out of
      // every other vehicle's public information before it reaches a client,
      // so there is no second loadout in the file to publish or withhold.
      loadouts: loadouts.map((life: ReplayLoadout) => {
        const ammo = activeLayout(life.setups?.ammo);
        const devices = activeLayout(life.setups?.devices);
        return {
          vehicle: life.entityId,
          at: Math.round(life.at * TICKS),
          optDevices: devices?.optDevices ?? [],
          boosters: devices?.boosters ?? [],
          consumables: ammo?.consumables ?? [],
          shells: (ammo?.shells ?? []).map((shell) => ({
            name: shell.name,
            type: shell.type,
            premium: shell.premium,
            count: shell.count,
          })),
          crew: (life.crew ?? []).map((member) => ({
            role: member.role,
            skills: member.skills,
          })),
        };
      }),
      // Every death, with whoever caused it where the recording heard who.
      //
      // The WHEN comes from `diedAt`, which is the battle's own results and so
      // knows about a tank nobody watched die; the WHO comes from the packet,
      // which only speaks for what the recording client could see. Taking the
      // better half of each rather than one or the other is why this is built
      // here and not in the parser: only this function holds both.
      // The bases being taken, in the clock the rest of this answer uses,
      // which is what says why a battle ended with tanks still on the field.
      capture: {
        updates: captures.updates.map((update) => [
          Math.round(update.at * TICKS),
          update.team,
          update.base,
          update.points,
          update.invaders,
          update.stopped ? 1 : 0,
        ]),
        captured: captures.captured.map((fall) => [
          Math.round(fall.at * TICKS),
          fall.team,
          fall.base,
        ]),
      },
      deaths,
      // What was typed, in the clock the rest of this answer uses.
      //
      // Published on the site owner's explicit decision, twice stated. It is
      // worth being plain about what it is: thirty people agreed to play a
      // battle, not to have their messages republished, and unlike a position
      // this is not something the game already shows to anyone who looks. The
      // parser hands it over as plain strings with the game's own markup taken
      // apart, so nothing a player typed is ever rendered as HTML.
      chat: motion.chat.map((line: ChatLine) => ({
        at: Math.round(line.at * TICKS),
        from: line.from,
        vehicle: line.vehicle,
        text: line.text,
        ally: line.colour === ALLY_COLOUR,
        command: line.command ?? null,
        // Handed over unresolved. On a real recording it is the sender's
        // VEHICLE id, the same id the tracks carry, but not for every command:
        // a waypoint's ran to nineteen digits and is plainly something else.
        // So the check is "does this name somebody in this battle", and the
        // list to check against is on the page, not here.
        sender: line.sender ?? null,
        // The message's own placeholders travel with it, unfilled: `%(target)s`
        // needs a name, and the names are on the page. Rounded here because a
        // reload of 4.9173 seconds is a reload of 5.
        target: line.target ?? null,
        reloadTime:
          line.reloadTime != null ? Math.round(line.reloadTime) : null,
        label: line.label ?? null,
        // Rounded like every other coordinate here: half a metre is already
        // under a pixel on a minimap.
        where: line.where
          ? { x: Math.round(line.where.x), z: Math.round(line.where.z) }
          : null,
      })),
    },
  };
}

/** A clock in seconds to ticks, never before the stream's start. */
const tickOf = (at: number, ticks: number) => Math.max(0, Math.round(at * ticks));

/**
 * The recorder's rack, modules, battle feed and view of their target, shaped
 * for the page. Shells are numbered by their place in the rack, in the order
 * the client first lists them, which is the loadout's own; consumables are
 * left out, since only their use would say anything and the loadout already
 * names them.
 */
function recorderState(
  motion: ReturnType<typeof readMotion>,
  ticks: number,
  /** The recorder's rack in its own order, by round, from the loadout. */
  rack: number[],
) {
  // A round's place is its place in the RACK, which is the order the page
  // draws the loadout in. It used to be the order the stream first mentioned
  // each round, and the stream only mentions a round when its count changes:
  // a battle that opened by firing the third kind numbered it first, so the
  // counts were drawn under the wrong pictures, and the main round, untouched
  // until the first shot, sat at a place the page had no picture for.
  const slots = [...rack];
  const ammo: [number, number, number][] = [];
  for (const entry of motion.ammo) {
    if ((entry.item & 0xf) !== 10) continue;
    let slot = slots.indexOf(entry.item);
    if (slot < 0) slot = slots.push(entry.item) - 1;
    ammo.push([tickOf(entry.at, ticks), slot, entry.quantity]);
  }
  return {
    ammo,
    ownDamage: motion.ownDamage.map(
      (entry) => [tickOf(entry.at, ticks), entry.extra, entry.code] as [number, number, number],
    ),
    events: motion.events
      .filter((event) => FEED_TYPES.has(event.type))
      .map(
        (event) =>
          // A critical hit carries a count of hits rather than hit points.
          [
            tickOf(event.at, ticks),
            event.type,
            event.target,
            event.type === 6 || event.type === 9 ? event.crits : event.amount,
          ] as [
            number,
            number,
            number,
            number,
          ],
      ),
    targetDamage: motion.targetDamage.map((entry) => ({
      at: tickOf(entry.at, ticks),
      vehicle: entry.vehicle,
      damaged: entry.damaged,
      destroyed: entry.destroyed,
    })),
  };
}

/** The feed events the page uses: damage dealt and received, the three
 * assists, blocked, and the critical hits either way. */
const FEED_TYPES = new Set([1, 2, 5, 6, 7, 9, 10, 11]);
