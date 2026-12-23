/**
 * Base captures, as the recording client was told about them.
 *
 * The server reports a capture through the avatar's own
 * `updateArena(updateType, argStr)`, `ARENA_UPDATE` in the client's
 * `constants.py`: `BASE_POINTS` (8) while a base is being taken and
 * `BASE_CAPTURED` (9) once it falls. `argStr` is a pickled tuple, protocol 2:
 *
 *     BASE_POINTS    (team, baseID, points, timeLeft, invadersCnt, capturingStopped)
 *     BASE_CAPTURED  (team, baseID)
 *
 * `team` is the team that OWNS the base, the one losing it; `points` runs from
 * 0 to 100. Measured on a real battle won by capture: an update every half
 * second from the first tank entering the circle, the points climbing one at
 * a time while `timeLeft` fell, then `BASE_CAPTURED` the moment they reached
 * 100.
 *
 * Read in a walk of its own rather than inside `readMotion`, for the reason
 * the loadouts are: the packets are ones that reader has no other use for,
 * and a second walk is nothing beside the decryption that preceded it.
 */

/** One reading of a base under capture. */
export interface CaptureUpdate {
  /** Seconds, on the stream's own clock. */
  at: number;
  /** The team that owns the base being taken. */
  team: number;
  base: number;
  /** 0 to 100. */
  points: number;
  /** Seconds until it falls at the current rate, as the server estimates. */
  timeLeft: number;
  /** Vehicles standing in the circle. */
  invaders: number;
  /** The capture is held: a defender in the circle, or damage reset it. */
  stopped: boolean;
}

/** A base falling. */
export interface BaseCaptured {
  at: number;
  team: number;
  base: number;
}

const BASE_POINTS = 8;
const BASE_CAPTURED = 9;

export function readCaptures(stream: Uint8Array): {
  updates: CaptureUpdate[];
  captured: BaseCaptured[];
} {
  const view = new DataView(stream.buffer, stream.byteOffset, stream.byteLength);
  const updates: CaptureUpdate[] = [];
  const captured: BaseCaptured[] = [];
  let cursor = 0;
  while (cursor + 12 <= stream.length) {
    const packetSize = view.getUint32(cursor, true) + 12;
    const type = view.getUint32(cursor + 4, true);
    const clock = view.getFloat32(cursor + 8, true);
    if (type === 0xffffffff || cursor + packetSize > stream.length) break;
    // An entity method: `[id u32][method u32][size u32][body]`. The method's
    // index is the entity definition's order, which an update can shift, so
    // the call is recognised by its body instead: an update code, a short
    // string, and a pickle that opens with the protocol 2 marker.
    if (type === 0x08 && packetSize >= 28 && Number.isFinite(clock)) {
      const body = cursor + 24;
      const kind = stream[body];
      const length = stream[body + 1];
      if (
        (kind === BASE_POINTS || kind === BASE_CAPTURED) &&
        length < 0xff &&
        body + 2 + length <= cursor + packetSize &&
        stream[body + 2] === 0x80 &&
        stream[body + 3] === 0x02
      ) {
        const values = pickledInts(stream, body + 4, body + 2 + length);
        if (kind === BASE_POINTS && values && values.length >= 6) {
          const [team, base, points, timeLeft, invaders, stopped] = values;
          updates.push({
            at: clock,
            team,
            base,
            points,
            timeLeft,
            invaders,
            stopped: stopped !== 0,
          });
        } else if (kind === BASE_CAPTURED && values && values.length >= 2) {
          captured.push({ at: clock, team: values[0], base: values[1] });
        }
      }
    }
    cursor += packetSize;
  }
  return { updates, captured };
}

/**
 * The integers of a flat pickled tuple, or null for anything else.
 *
 * Only the opcodes these two calls use: a tuple opened by MARK and closed by
 * TUPLE, or the two-item TUPLE2, holding small ints (BININT1, BININT2, BININT)
 * and booleans (NEWTRUE, NEWFALSE). Anything else means this is not the call
 * it looked like, and it is dropped rather than guessed at.
 */
function pickledInts(bytes: Uint8Array, from: number, to: number): number[] | null {
  const out: number[] = [];
  let at = from;
  while (at < to) {
    const op = bytes[at];
    if (op === 0x28) at += 1; // MARK
    else if (op === 0x4b) { // BININT1
      out.push(bytes[at + 1]);
      at += 2;
    } else if (op === 0x4d) { // BININT2
      out.push(bytes[at + 1] | (bytes[at + 2] << 8));
      at += 3;
    } else if (op === 0x4a) { // BININT
      out.push(
        (bytes[at + 1] | (bytes[at + 2] << 8) | (bytes[at + 3] << 16) | (bytes[at + 4] << 24)) >> 0,
      );
      at += 5;
    } else if (op === 0x88 || op === 0x89) { // NEWTRUE, NEWFALSE
      out.push(op === 0x88 ? 1 : 0);
      at += 1;
    } else if (op === 0x74 || op === 0x86 || op === 0x87) { // TUPLE, TUPLE2, TUPLE3
      at += 1;
    } else if (op === 0x2e) { // STOP
      return out;
    } else return null;
  }
  return out;
}
