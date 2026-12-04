"use client";

import { useEffect, useRef } from "react";
import { Season } from "@unicum.gg/shared";
import { useSeason } from "./use-season";

/** One flake per this many square pixels of viewport, so a phone gets fewer. */
const AREA_PER_FLAKE = 20_000;
const MAX_FLAKES = 90;

/**
 * How far down the viewport the snow falls before it has faded out. Snow over
 * a table reads as dust on the figures, so it falls through the top of the
 * page, where the header and the hero sit, and is gone before the content.
 */
const FADE_FROM = 0.2;
const FADE_TO = 0.6;

interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
}

/**
 * Three depths: a haze of faint 2px flakes at the back, a middle layer, and a
 * few large flakes in front. A single uniform size reads as noise; the spread
 * is what reads as snow falling past the page.
 */
function spawn(width: number, height: number, anywhere: boolean): Flake {
  const depth = Math.random();
  const size = depth < 0.65 ? 2 : depth < 0.93 ? 4 : 7;
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height * FADE_TO : -size,
    size,
    // Nearer flakes fall faster and sway wider, which is what reads as depth.
    speed: 10 + size * 7 + Math.random() * 8,
    sway: 4 + size * 2.5 + Math.random() * 8,
    phase: Math.random() * Math.PI * 2,
    alpha: size === 2 ? 0.3 + Math.random() * 0.2 : 0.65 + Math.random() * 0.3,
  };
}

/**
 * A light snowfall over the page while the winter season is on.
 *
 * Square flakes, like everything else on the site. One fixed canvas that never
 * takes a click, started once the browser is idle so it never competes with
 * the page's own first render, paused while the tab is hidden, and absent for
 * a reader who asked their system for less motion.
 */
export function Snowfall() {
  const { season, enabled } = useSeason();
  const ref = useRef<HTMLCanvasElement>(null);
  const active = enabled && season === Season.Winter;

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let flakes: Flake[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(
        MAX_FLAKES,
        Math.round((width * height) / AREA_PER_FLAKE),
      );
      flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(spawn(width, height, true));
    };

    const draw = (time: number) => {
      const dt = last ? Math.min((time - last) / 1000, 0.1) : 0;
      last = time;
      context.clearRect(0, 0, width, height);
      // Read every frame: the theme switch changes it without a reload, and
      // white flakes vanish on the light background.
      const dark = document.documentElement.classList.contains("dark");
      context.fillStyle = dark ? "#ffffff" : "#94a3b8";
      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i];
        flake.y += flake.speed * dt;
        flake.phase += dt * 0.8;
        if (flake.y > height * FADE_TO) {
          flakes[i] = spawn(width, height, false);
          continue;
        }
        const x = flake.x + Math.sin(flake.phase) * flake.sway;
        const fade = Math.min(
          1,
          Math.max(0, (height * FADE_TO - flake.y) / (height * (FADE_TO - FADE_FROM))),
        );
        context.globalAlpha = flake.alpha * fade;
        context.fillRect(Math.round(x), Math.round(flake.y), flake.size, flake.size);
      }
      context.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      if (frame || document.hidden) return;
      last = 0;
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    // Safari has no requestIdleCallback.
    const idleSupported = typeof window.requestIdleCallback === "function";
    const idle = idleSupported
      ? window.requestIdleCallback(start, { timeout: 2000 })
      : setTimeout(start, 500);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (idleSupported) window.cancelIdleCallback(idle as number);
      else clearTimeout(idle);
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      context.clearRect(0, 0, width, height);
    };
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[25] h-full w-full motion-reduce:hidden"
    />
  );
}
