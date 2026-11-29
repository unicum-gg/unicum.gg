import type { ComponentProps } from "react";

/**
 * Frontline, drawn in the grammar of the Phosphor set the navigation uses (a
 * 256 grid, a 16 stroke, round joins, the same 1em default size), from the
 * mode's own emblem (`gui/maps/icons/epicBattles/modeIcon.png` on the
 * wot.assets mirror, filed under `battleTypes` as `epicbattle` and `frontline`
 * too): three swords fanned out behind a framed diamond, one upright and two
 * crossed, only their blades and hilts showing past it.
 *
 * "Epic battle" is the client's name for Frontline, not for Grand Battles,
 * which it files as a kind of random battle and draws with the random dice.
 *
 * The diamond's core is filled, the dark stone in the emblem's gold frame: it
 * gives the eye a centre, which at 18 pixels is what keeps six spokes reading
 * as swords round a jewel rather than as a sun.
 */
export function FrontlineIcon(props: ComponentProps<"svg">) {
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
      <path d="M128 72 L184 128 L128 184 L72 128 Z" />
      <path d="M128 108 L148 128 L128 148 L108 128 Z" fill="currentColor" />
      {/* The upright sword: blade above, hilt and crossguard below. */}
      <line x1="128" y1="68" x2="128" y2="16" />
      <line x1="128" y1="192" x2="128" y2="232" />
      <line x1="108" y1="196" x2="148" y2="196" />
      {/* The sword whose blade points up and left. */}
      <line x1="76" y1="98" x2="31" y2="72" />
      <line x1="183.4" y1="160" x2="218.1" y2="180" />
      <line x1="176.9" y1="179.3" x2="196.9" y2="144.7" />
      {/* Its mirror, blade up and right. */}
      <line x1="180" y1="98" x2="225" y2="72" />
      <line x1="72.6" y1="160" x2="37.9" y2="180" />
      <line x1="59.1" y1="144.7" x2="79.1" y2="179.3" />
    </svg>
  );
}
