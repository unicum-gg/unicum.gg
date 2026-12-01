import type { ComponentProps } from "react";

/**
 * Stronghold, drawn in the grammar of the Phosphor set the navigation uses (a
 * 256 grid, a 16 stroke, round joins, the same 1em default size): a crenellated
 * rampart with its gate, the place the clan holds.
 *
 * The client has no emblem of its own for the mode (it shows Advances' bunker
 * for every Stronghold battle), so this one is drawn from the name. Wide and
 * low on purpose, so it reads apart from the Maneuvers tower, which is tall and
 * pointed, a few rows away in the same list.
 */
export function StrongholdIcon(props: ComponentProps<"svg">) {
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
      <path d="M24 216 V80 H56 V104 H88 V80 H120 V104 H136 V80 H168 V104 H200 V80 H232 V216 Z" />
      <path d="M104 216 V172 A24 24 0 0 1 152 172 V216" />
    </svg>
  );
}
