import { TICKS } from "./ticks";

/** A coordinate to a tenth of a metre, which is finer than any map draws. */
export const round1 = (value: number) => Math.round(value * 10) / 10;

/** The smallest change of aim worth sending, in radians: about three degrees. */
const AIM_STEP = 0.05;

/**
 * Where a vehicle's gun points over time, from north towards east: the hull's
 * heading plus the turret's angle on it, read at every moment either changed.
 * Only moments both are known count, since one without the other points the
 * gun at nothing in particular.
 */
export function aimOf(hull: [number, number][], turret: [number, number][]): [number, number][] {
  const times = [...new Set([...hull, ...turret].map(([at]) => at))].sort((a, b) => a - b);
  const out: [number, number][] = [];
  let h = -1;
  let g = -1;
  for (const at of times) {
    while (h + 1 < hull.length && hull[h + 1][0] <= at) h += 1;
    while (g + 1 < turret.length && turret[g + 1][0] <= at) g += 1;
    if (h < 0 || g < 0) continue;
    let angle = hull[h][1] + turret[g][1];
    angle = Math.atan2(Math.sin(angle), Math.cos(angle));
    const last = out.at(-1);
    const turned = last ? Math.abs(Math.atan2(Math.sin(angle - last[1]), Math.cos(angle - last[1]))) : Infinity;
    if (turned > AIM_STEP) out.push([Math.round(at * TICKS), Math.round(angle * 1000) / 1000]);
  }
  return out;
}

/**
 * Every `stride` ticks at most, keeping the ends.
 *
 * The first point of each window rather than an average: these are positions,
 * and a vehicle averaged between two moments stands where it never was. The
 * last point is always kept, so a track still finishes where its vehicle did.
 *
 * `stride` of zero hands the points back untouched, which is what the site's
 * own viewer asks for.
 */
export function everyNTicks(points: [number, number, number][], stride: number) {
  if (stride <= 0 || points.length < 3) return points;
  const out: [number, number, number][] = [];
  let next = -Infinity;
  for (const point of points) {
    if (point[0] >= next) {
      out.push(point);
      next = point[0] + stride;
    }
  }
  const last = points[points.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

/**
 * One track, rounded but not thinned.
 *
 * **Every point the replay holds.** An earlier version kept two a second, on
 * the grounds that a plan view of tanks topping out at 60 km/h cannot show
 * more. It can: the recording is ten a second (measured, median gap 0.1 s),
 * and at two the viewer draws a tank as a sequence of straight segments that
 * reads as a stutter however smoothly it interpolates between them. Keeping
 * everything costs 77 to 105 KB gzipped against 23 to 29, on a response
 * cached for a day, which is a trade worth making once.
 *
 * Hundredths of a second, not tenths, for the same reason: with points a
 * tenth apart, rounding the clock to tenths quantises the timing by the whole
 * of the gap, and the stutter comes back through the timestamps instead.
 *
 * Coordinates are rounded to whole metres, which is where the compression
 * comes from: half a metre is already under a pixel on a minimap, and a
 * vehicle sitting still then writes the same numbers, which deflate to
 * nothing.
 */
export function thin(
  points: [number, number, number, number][],
): [number, number, number][] {
  const out: [number, number, number][] = [];
  let last = -1;
  for (const [at, x, , z] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    const when = Math.round(at * 100);
    // Two samples landing on the same hundredth are the same instant as far
    // as anything drawn from this is concerned.
    if (when === last) continue;
    last = when;
    out.push([when, Math.round(x), Math.round(z)]);
  }
  return out;
}
