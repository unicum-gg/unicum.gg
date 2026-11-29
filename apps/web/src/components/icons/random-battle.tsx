import type { ComponentProps } from "react";

/**
 * Random Battles, drawn from the game's own battle type emblem
 * (`gui/maps/icons/battleTypes/136x136/random.png`): two dice, the left one
 * face-on and tilted, the right one in three-quarter view.
 */
export function RandomBattleIcon(props: ComponentProps<"svg">) {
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
      <g transform="rotate(-10 64 144)">
        <rect x="16" y="96" width="96" height="96" rx="18" />
        <g fill="currentColor" stroke="none">
          <circle cx="40" cy="120" r="11" />
          <circle cx="88" cy="120" r="11" />
          <circle cx="64" cy="144" r="11" />
          <circle cx="40" cy="168" r="11" />
          <circle cx="88" cy="168" r="11" />
        </g>
      </g>
      <path d="M184 56 L240 86 L240 150 L184 180 L128 150 L128 86 Z" />
      <path d="M128 86 L184 116 L240 86 M184 116 V180" />
      <g fill="currentColor" stroke="none">
        <circle cx="184" cy="86" r="11" />
        <circle cx="150" cy="124" r="11" />
        <circle cx="162" cy="152" r="11" />
        <circle cx="206" cy="124" r="11" />
        <circle cx="218" cy="148" r="11" />
      </g>
    </svg>
  );
}
