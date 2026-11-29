import type { ComponentProps } from "react";

/**
 * Rampage, drawn in the grammar of the Phosphor set the navigation uses (a
 * 256 grid, a 16 stroke, round joins, the same 1em default size), from the
 * mode's own emblem (`gui/maps/icons/battleTypes/136x136/fallout.png` on the
 * wot.assets mirror): a tank seen head-on, standing on its two tracks.
 *
 * The emblem raises the gun straight up, and drawn that way at 18 pixels the
 * tank read as a ceiling lamp, so the gun points at the reader instead, a
 * muzzle in the middle of the turret, which is how a tank reads from the front.
 */
export function RampageIcon(props: ComponentProps<"svg">) {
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
      <path d="M68 124 V100 C68 80 84 68 104 68 H152 C172 68 188 80 188 100 V124" />
      <circle cx="128" cy="100" r="14" />
      <path d="M20 148 L44 124 H212 L236 148 V164 H20 Z" />
      <rect x="28" y="164" width="64" height="48" rx="10" />
      <rect x="164" y="164" width="64" height="48" rx="10" />
    </svg>
  );
}
