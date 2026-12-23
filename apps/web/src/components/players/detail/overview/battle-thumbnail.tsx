"use client";

import type { Region } from "@unicum.gg/wargaming";
import { MinimapImage } from "@/components/maps/minimap-image";
import { TankRender } from "@/components/tanks/detail/render";
import { cn } from "@/lib/utils";

/**
 * A battle at a glance: its map laid down as the ground, the vehicle on it.
 *
 * The tank renders are seen from three quarters above, so the minimap is laid
 * into the same perspective rather than shown flat behind them: it becomes the
 * floor the vehicle stands on, gridded like the game's own map, and the name
 * and the length sit in the corner the haze darkens.
 *
 * **The render is framed on the TANK, not on the picture.** Every render is
 * 1920 x 900 with the vehicle's centre at 38.7% / 55.6% and the right half
 * empty, and the vehicle's size varies a great deal from one tank to the next.
 * Fitting the picture into the box (what this did first) drew a small tank
 * somewhere left of centre and a large one cut off. So the picture is sized off
 * the box's height and translated by that point, as a share of its own size,
 * which lands every vehicle's centre on the same spot whatever its build. The
 * fallbacks `TankRender` walks through are re-framed into that same layout.
 */
export function BattleThumbnail({
  region,
  mapImage,
  arenaId,
  title,
  length,
  tank,
  size = "row",
}: {
  /**
   * `row` is the battle list's 144 x 56. `hero` is the battle page's header,
   * twice the height: the perspective deepens with it, or the larger ground
   * reads as tilted twice as steeply, and the caption grows to match.
   */
  size?: "row" | "hero";
  region: Region;
  mapImage: string;
  arenaId: string;
  /** The map's name, in the reader's language. */
  title: string;
  /** The battle's length, already formatted, or null. */
  length: string | null;
  tank: { tag: string; slug: string | null; name: string } | null;
}) {
  return (
    <span
      className={cn(
        "relative shrink-0 overflow-hidden rounded bg-[#0d0d0f] [perspective-origin:70%_0%]",
        size === "row"
          ? "my-2 h-14 w-24 [perspective:260px] sm:w-36"
          : "h-28 w-full [perspective:520px] sm:w-56",
      )}
    >
      {/* The ground. Wider than the box and tilted away, so its far edge
          leaves the frame and only the near part of the map is read, which is
          where the vehicle stands. */}
      <span className="absolute top-[-82%] left-[-6%] aspect-square w-[118%] [transform:rotateX(58deg)_rotateZ(-28deg)]">
        <MinimapImage
          // The catalogue's answer when it has one: an Onslaught night arena
          // ships a daylight image under its own name, so deriving the url
          // from the id drew the wrong map.
          src={mapImage}
          arenaId={arenaId}
          alt={title}
          sizes={size === "row" ? "170px" : "420px"}
          className="h-full w-full object-cover"
        />
        {/* The game map's own grid, which is what makes a tilted texture read
            as a map rather than as a blurred photograph. */}
        <span
          aria-hidden
          className="absolute inset-0 [background:linear-gradient(rgba(255,255,255,.09)_1px,transparent_1px)_0_0/10%_10%,linear-gradient(90deg,rgba(255,255,255,.09)_1px,transparent_1px)_0_0/10%_10%]"
        />
      </span>
      {/* A light haze over the far side, where the name is set: enough to
          keep the name readable on a pale map, no more. */}
      <span
        aria-hidden
        className="absolute inset-0 z-[1] [background:linear-gradient(to_bottom,rgba(13,13,15,.75)_0%,rgba(13,13,15,.1)_40%,transparent_60%),linear-gradient(to_right,rgba(13,13,15,.3),transparent_35%)]"
      />
      {tank ? (
        // Sized off the box's height (the picture's height is 164% of it),
        // then moved so the vehicle's centre lands two thirds across and just
        // below the middle: `translate` takes its share from the picture's own
        // size, which is exactly the 38.7% / 55.6% the renders are laid out on.
        <span className="pointer-events-none absolute top-[59%] left-[66.7%] z-[2] aspect-[1920/900] h-[164%] -translate-x-[38.7%] -translate-y-[55.6%]">
          <TankRender
            tag={tank.tag}
            region={region}
            slug={tank.slug ?? tank.tag}
            name={tank.name}
            priority={false}
            sizes={size === "row" ? "200px" : "400px"}
            className="object-cover drop-shadow-[0_4px_3px_rgba(0,0,0,0.9)]"
          />
        </span>
      ) : null}
      <span
        className={cn(
          "absolute z-[3] flex max-w-[calc(100%-0.75rem)] flex-col leading-none",
          size === "row" ? "top-1 left-1.5" : "top-2 left-2.5",
        )}
      >
        <span
          className={cn(
            "truncate font-semibold text-white",
            size === "row" ? "text-xs" : "text-base",
          )}
        >
          {title}
        </span>
        {length ? (
          <span
            className={cn(
              "text-white/60 tabular-nums",
              size === "row" ? "mt-0.5 text-[10px]" : "mt-1 text-xs",
            )}
          >
            {length}
          </span>
        ) : null}
      </span>
    </span>
  );
}
