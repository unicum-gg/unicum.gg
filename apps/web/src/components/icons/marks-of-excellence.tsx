import type { ComponentProps } from "react";

/**
 * Marks of Excellence, drawn in the grammar of the Phosphor set the rest of the
 * navigation uses: a 256 grid, a 16 stroke, round joins, nothing filled, and
 * the same 1em default size, so it sits beside them without looking imported.
 *
 * Phosphor has nothing for it (the medal it stood in for is the game's other
 * kind of award), so it is taken from the mark itself: the client paints a mark
 * as a slanted band round the gun, one per mark, and three is the honour the
 * pages are about (`gui/maps/icons/library/marksOnGun` on the wot.assets
 * mirror).
 */
export function MarksOfExcellenceIcon(props: ComponentProps<"svg">) {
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
      <path d="M48 192 L80 64 H104 L72 192 Z" />
      <path d="M104 192 L136 64 H160 L128 192 Z" />
      <path d="M160 192 L192 64 H216 L184 192 Z" />
    </svg>
  );
}
