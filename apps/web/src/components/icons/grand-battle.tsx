import type { ComponentProps } from "react";

/**
 * Grand Battles, drawn in the grammar of the Phosphor set the navigation uses
 * (a 256 grid, a 16 stroke, round joins, the same 1em default size): two teams
 * lined up either side of a front, which is what sets the mode apart, thirty
 * vehicles a side rather than fifteen.
 *
 * The client has no emblem for it to be taken from: it files Grand Battles as a
 * kind of random battle and draws them with the random dice. Its "epic battle"
 * emblem, the swords round a diamond, is Frontline's (`./frontline`).
 */
export function GrandBattleIcon(props: ComponentProps<"svg">) {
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
      <circle cx="56" cy="64" r="20" />
      <circle cx="56" cy="128" r="20" />
      <circle cx="56" cy="192" r="20" />
      <line x1="128" y1="48" x2="128" y2="208" />
      <circle cx="200" cy="64" r="20" />
      <circle cx="200" cy="128" r="20" />
      <circle cx="200" cy="192" r="20" />
    </svg>
  );
}
