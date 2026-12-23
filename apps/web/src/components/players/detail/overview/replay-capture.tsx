"use client";

import type { TranslateFunction } from "@onruntime/translations";
import type { MapMarker } from "@unicum.gg/shared";
import { cn } from "@/lib/utils";

/**
 * How long a capture reading stays current, in seconds. The server sends one
 * every half second while a base is contested and stops when the circle
 * empties, so a reading older than this means the capture is over.
 */
const FRESH_S = 1.5;

/** One base's capture as it stands at the playhead. */
type CaptureState = {
  /** The team that owns the base. */
  team: number;
  base: number;
  points: number;
  invaders: number;
  stopped: boolean;
  /** It fell, at or before the playhead. */
  fallen: boolean;
};

/**
 * Every base being taken, or taken, at `at` seconds.
 *
 * A base is shown while its newest reading is fresh and above zero, and for
 * good once it has fallen: that is the moment the battle ended, and a reader
 * scrubbing back to it should see why.
 */
export function capturesAt(
  capture: { updates: number[][]; captured: number[][] } | undefined,
  at: number,
  ticks: number,
): CaptureState[] {
  if (!capture) return [];
  const now = at * ticks;
  const latest = new Map<string, number[]>();
  for (const update of capture.updates) {
    if (update[0] > now) break;
    latest.set(`${update[1]}:${update[2]}`, update);
  }
  const out: CaptureState[] = [];
  const fallen = new Set(
    capture.captured.filter((fall) => fall[0] <= now).map((fall) => `${fall[1]}:${fall[2]}`),
  );
  for (const [key, update] of latest) {
    const [tick, team, base, points, invaders, stopped] = update;
    const isFallen = fallen.has(key);
    if (!isFallen && (points <= 0 || now - tick > FRESH_S * ticks)) continue;
    out.push({
      team,
      base,
      points: isFallen ? 100 : points,
      invaders,
      stopped: stopped === 1,
      fallen: isFallen,
    });
  }
  return out;
}

/**
 * The capture bars, one per contested base, the way the game's own panel draws
 * them above the battle: whose base it is, how far along, how many are in the
 * circle. Red when it is the reader's side losing its base, green when it is
 * theirs taking the other one.
 */
export function CaptureBars({
  states,
  ourTeam,
  t,
}: {
  states: CaptureState[];
  ourTeam: number;
  t: TranslateFunction;
}) {
  if (states.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 bg-black/60 px-3 py-2 backdrop-blur-sm">
      {states.map((state) => {
        const ours = state.team === ourTeam;
        return (
          <div key={`${state.team}:${state.base}`} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className={cn("font-medium", ours ? "text-red-400" : "text-emerald-400")}>
                {state.fallen
                  ? t(ours ? "replay.capture.fallen-ours" : "replay.capture.fallen-theirs")
                  : t(ours ? "replay.capture.ours" : "replay.capture.theirs")}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {state.fallen ? null : (
                  <>
                    {t("replay.capture.invaders", { count: state.invaders })}
                    {state.stopped ? ` · ${t("replay.capture.held")}` : null}
                    {" · "}
                  </>
                )}
                {state.points}%
              </span>
            </div>
            <div className="bg-foreground/10 h-1.5 w-full overflow-hidden rounded-full">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300 ease-linear",
                  ours ? "bg-red-500" : "bg-emerald-500",
                  state.stopped && !state.fallen && "opacity-50",
                )}
                style={{ width: `${state.points}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * The same capture on the map: the attacked base's circle filling, clockwise,
 * in the colour of whoever is gaining. Drawn over the mode's own flags so the
 * reader sees WHERE the battle is being decided, not only that it is.
 */
export function CaptureRings({
  states,
  bases,
  ourTeam,
  sizeX,
  sizeY,
}: {
  states: CaptureState[];
  bases: { team1: MapMarker[]; team2: MapMarker[] };
  ourTeam: number;
  /** The capture circle as a percent of the map, like the overlay's. */
  sizeX: number;
  sizeY: number;
}) {
  return (
    <>
      {states.map((state) => {
        const list = state.team === 1 ? bases.team1 : state.team === 2 ? bases.team2 : [];
        // Base ids count from one in each team's list; a mode with a single
        // base per side has the one.
        const marker = list[state.base - 1] ?? list[0];
        if (!marker) return null;
        const colour = state.team === ourTeam ? "rgb(239 68 68)" : "rgb(16 185 129)";
        return (
          <span
            key={`${state.team}:${state.base}`}
            aria-hidden
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: `${marker.left}%`,
              top: `${marker.top}%`,
              width: `${sizeX}%`,
              height: `${sizeY}%`,
              background: `conic-gradient(${colour} ${state.points * 3.6}deg, transparent 0deg)`,
              opacity: state.stopped && !state.fallen ? 0.35 : 0.55,
              // A ring rather than a disc, so the flag under it stays readable.
              mask: "radial-gradient(circle, transparent 58%, black 60%)",
              WebkitMask: "radial-gradient(circle, transparent 58%, black 60%)",
            }}
          />
        );
      })}
    </>
  );
}
