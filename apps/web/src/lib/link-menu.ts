/**
 * The two decisions a menu of links makes in the browser, kept apart from the
 * component so they can be pinned.
 */

/** The part of a click event these decisions read, so a test can build one. */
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

/** The keys that move the focus inside an open menu. */
export enum MenuKey {
  Down = "ArrowDown",
  Up = "ArrowUp",
  Home = "Home",
  End = "End",
}

/**
 * Where the focus goes from `current` when `key` is pressed, over `enabled`,
 * one flag per item in the order they are drawn. Disabled items are skipped
 * and the ends wrap, as a native select's do. `current` is -1 when nothing in
 * the menu holds the focus yet, in which case Down lands on the first enabled
 * item and Up on the last. Returns -1 when no item can take the focus, and for
 * a key the menu does not handle.
 */
export function nextMenuIndex(
  enabled: readonly boolean[],
  current: number,
  key: string,
): number {
  const count = enabled.length;
  if (!enabled.some(Boolean)) return -1;
  const firstFrom = (start: number, step: 1 | -1): number => {
    for (let i = 0; i < count; i++) {
      const at = (((start + step * i) % count) + count) % count;
      if (enabled[at]) return at;
    }
    return -1;
  };
  switch (key) {
    case MenuKey.Home:
      return firstFrom(0, 1);
    case MenuKey.End:
      return firstFrom(count - 1, -1);
    case MenuKey.Down:
      return current < 0 ? firstFrom(0, 1) : firstFrom(current + 1, 1);
    case MenuKey.Up:
      return current < 0 ? firstFrom(count - 1, -1) : firstFrom(current - 1, -1);
    default:
      return -1;
  }
}
