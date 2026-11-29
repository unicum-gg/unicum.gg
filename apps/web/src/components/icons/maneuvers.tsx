import type { ComponentProps } from "react";

/**
 * Maneuvers, drawn in the grammar of the Phosphor set the navigation uses (a
 * 256 grid, a 16 stroke, round joins, the same 1em default size), from the
 * event's own badges (`gui/maps/icons/library/badges/80x80/badge_134.png` and
 * `badge_135.png` on the wot.assets mirror): the crenellated tower they are
 * built around, its foot pointed like the hexagon that frames it there.
 *
 * The badge draws the tower from a corner, with an edge down the middle, and
 * that edge was left out: at 18 pixels it split the tower into two shields.
 */
export function ManeuversIcon(props: ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M48 64 V40 H80 V64 H112 V40 H144 V64 H176 V40 H208 V176 L128 224 L48 176 Z" />
    </svg>
  );
}
