"use client";

import { plyrLayoutIcons } from "@vidstack/react/player/layouts/plyr";
import { Fullscreen, Maximize2, Minimize, Minimize2 } from "lucide-react";
import { Presentation } from "@/components/tanks/detail/viewer/presentation";
import type { TranslateFunction } from "@onruntime/translations";
import { Slider } from "@/components/ui/slider";
import { clock } from "./replay-math";

/**
 * The transport, drawn as the site's video player draws its own (the
 * Plyr layout in the brand colour): the same icons, a borderless
 * button that fills with the brand on hover, a thin rail filled in the
 * brand with a white handle, and the time in the same small type. One
 * player across the site, whether it plays a video or a battle.
 */
/** The rates offered, in battle seconds per second: real time up to a battle
 * in under a minute. */
const SPEEDS = [1, 2, 4, 8, 16];

export function Transport({
  at,
  duration,
  playing,
  ended,
  setAt,
  setPlaying,
  speed,
  setSpeed,
  presentation,
  onPresentation,
  t,
}: {
  at: number;
  duration: number;
  playing: boolean;
  ended: boolean;
  setAt: (at: number) => void;
  setPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  /** Battle seconds per second of playback. */
  speed: number;
  setSpeed: (speed: number) => void;
  /** How much room the viewer has, and the way to ask for more: the tank
   * page's two sizes, filling the window or the screen. */
  presentation: Presentation;
  onPresentation: (next: Presentation) => void;
  t: TranslateFunction;
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <button
        type="button"
        onClick={() => {
          // From the end, play means from the start again, as a video
          // player's replay button does: resuming at the last frame stopped
          // on the next one.
          if (!playing && ended) setAt(0);
          setPlaying((p) => !p);
        }}
        aria-label={
          playing ? t("replay.pause") : ended ? t("replay.restart") : t("replay.play")
        }
        className="hover:bg-brand focus-visible:bg-brand focus-visible:ring-brand/40 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] transition-colors outline-none hover:text-white focus-visible:text-white focus-visible:ring-3"
      >
        {playing ? (
          <plyrLayoutIcons.Pause className="size-[18px] fill-current" />
        ) : ended ? (
          <plyrLayoutIcons.Restart className="size-[18px] fill-current" />
        ) : (
          <plyrLayoutIcons.Play className="size-[18px] fill-current" />
        )}
      </button>
      <Slider
        value={[at]}
        min={0}
        max={Math.max(1, duration)}
        step={0.5}
        onValueChange={([value]) => {
          setPlaying(false);
          setAt(value);
        }}
        // A tall hit area round a thin rail: the root was only the rail's own
        // five pixels, so a click a hair above or below it landed on nothing
        // and the only way to move was to drag the thumb.
        className="flex-1 cursor-pointer py-3 [&_[data-slot=slider-range]]:bg-brand [&_[data-slot=slider-thumb]]:size-[13px] [&_[data-slot=slider-thumb]]:border-0 [&_[data-slot=slider-thumb]]:shadow-[0_1px_1px_rgba(35,40,47,0.15),0_0_0_1px_rgba(35,40,47,0.2)] [&_[data-slot=slider-thumb]]:ring-brand/30 [&_[data-slot=slider-track]]:h-[5px]"
      />
      <span className="shrink-0 text-[13px] tabular-nums">
        {clock(at)}
        <span className="text-muted-foreground"> / {clock(duration)}</span>
      </span>
      {/* The speed: one click, the next rate, back to the first after the
          last, rather than a menu to open for a choice of five. */}
      <button
        type="button"
        onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
        aria-label={t("replay.speed")}
        title={t("replay.speed")}
        className="hover:bg-brand focus-visible:bg-brand focus-visible:ring-brand/40 inline-flex h-8 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-[4px] px-1.5 text-[13px] font-medium tabular-nums transition-colors outline-none hover:text-white focus-visible:text-white focus-visible:ring-3"
      >
        {`${speed}×`}
      </button>
      {/* Two buttons rather than one that cycles, as on the tank page: the
          window and the screen are two different offers, and a reader who
          wants the screen should not pass through the window to ask. */}
      {([Presentation.Windowed, Presentation.Screen] as const).map((size) => {
        const on = presentation === size;
        const words = t(`replay.size.${size}.${on ? "leave" : "enter"}`);
        const Icon = on
          ? size === Presentation.Windowed
            ? Minimize2
            : Minimize
          : size === Presentation.Windowed
            ? Maximize2
            : Fullscreen;
        return (
          <button
            key={size}
            type="button"
            onClick={() => onPresentation(size)}
            aria-label={words}
            aria-pressed={on}
            title={words}
            className="hover:bg-brand focus-visible:bg-brand focus-visible:ring-brand/40 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] transition-colors outline-none hover:text-white focus-visible:text-white focus-visible:ring-3"
          >
            <Icon className="size-4" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
