"use client";

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";

/**
 * Positions the one pill that marks the lit link (`data-lit`), so it slides from the
 * old link to the new one on navigation instead of the highlight jumping.
 *
 * Returns the ref for the list (the pill is placed relative to it) and the
 * pill's style, or `null` until it has been measured: until then the active
 * link paints its own background, so the server-rendered page is never without
 * one. The first placement does not animate (`settled`), or the pill would fly
 * in from the top of the list on every page load.
 */
export function useActiveIndicator(
  lit: string | null,
  collapsed: ReadonlySet<string>,
) {
  const listRef = useRef<HTMLElement>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const place = () => {
      const link = list.querySelector<HTMLElement>("[data-lit]");
      // A lit link inside a folded group has no row to sit on. Folded is read
      // from the attribute and from the height, since on load the CSS folds a
      // group before React has read the cookie.
      const body = link?.closest<HTMLElement>("[data-group-body]");
      if (!link || link.closest("[data-folded]") || body?.clientHeight === 0) {
        setStyle(null);
        return;
      }
      setStyle({
        transform: `translate(${link.offsetLeft}px, ${link.offsetTop}px)`,
        width: link.offsetWidth,
        height: link.offsetHeight,
      });
    };
    place();
    const frame = requestAnimationFrame(() => setSettled(true));
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [lit, collapsed]);

  return { listRef, style, animated: settled };
}
