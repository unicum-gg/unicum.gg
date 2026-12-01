import type { ComponentProps } from "react";

/**
 * Clan Wars, drawn in the grammar of the Phosphor set the navigation uses (a
 * 256 grid, a 16 stroke, round joins, the same 1em default size), from the
 * insignia the client gives clan battles (`gui/maps/icons/battleTypes/136x136/
 * clan.png` on the wot.assets mirror): a star over a chevron, here on the
 * pointed patch the game's team and eSport insignia wear it on.
 *
 * The star is filled: outlined at this size it closed up into a blot no
 * different from a filled one, only blurrier.
 */
export function ClanWarsIcon(props: ComponentProps<"svg">) {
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
      <path d="M48 40 H208 V160 L128 224 L48 160 Z" />
      <path
        d="M128 56 L136.9 79.8 L162.2 80.9 L142.4 96.7 L149.2 121.1 L128 107.1 L106.8 121.1 L113.6 96.7 L93.8 80.9 L119.1 79.8 Z"
        fill="currentColor"
      />
      <polyline points="80 152 128 176 176 152" />
    </svg>
  );
}
