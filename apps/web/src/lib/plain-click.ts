/** The part of a click event `isPlainClick` reads, so a test can build one. */
export type ClickLike = {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
};

/**
 * Whether a click is the plain one we answer ourselves, rather than the reader
 * asking their browser for a second tab, a new window or a download. Those are
 * left to the browser, which is the whole point of rendering a link.
 */
export function isPlainClick(event: ClickLike): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
