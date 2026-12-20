/**
 * The highlight the reader's own row wears, floating or in place on the board.
 * Kept out of the `"use client"` module beside it, since a server component
 * importing a plain value from one is handed a client reference instead.
 */
export const OWN_ROW_CLASS = "bg-brand/12 hover:bg-brand/18";

/**
 * Props that turn a board's `<thead>` into the ghost a floating row lays its
 * columns out with (see `OwnRow`'s `head`).
 */
export const OWN_ROW_GHOST_HEAD = {
  "aria-hidden": true,
  inert: true,
  className:
    "invisible [&_*]:h-0! [&_*]:overflow-hidden [&_*]:border-0! [&_*]:py-0! [&_*]:text-[0px]! [&_*]:leading-[0]! [&_svg]:hidden",
} as const;
