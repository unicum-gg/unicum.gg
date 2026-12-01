import type { ComponentProps } from "react";

/**
 * Onslaught, drawn in the grammar of the Phosphor set the navigation uses (a
 * 256 grid, a 16 stroke, round joins, the same 1em default size), from the
 * mode's own emblem (`gui/maps/icons/battleTypes/136x136/comp7.png` on the
 * wot.assets mirror): an arrowhead notched at its base, flanked by two blades
 * a side, the inner pair taller, each with its inner edge upright and its foot
 * cut along the arrowhead's notch.
 *
 * The arrowhead is outlined like every other icon here. The blades are filled
 * because they are too narrow to hold an outline: drawn with a stroke they
 * closed up into smudges at the 18 pixels the sidebar shows them at.
 */
export function OnslaughtIcon(props: ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden
      {...props}
    >
      <path
        d="M128 24 L190 216 L128 176 L66 216 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth={16}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M64 80 L64 176 L28 196 Z" />
      <path d="M192 80 L192 176 L228 196 Z" />
      <path d="M38 100 L38 156 L10 172 Z" />
      <path d="M218 100 L218 156 L246 172 Z" />
    </svg>
  );
}
