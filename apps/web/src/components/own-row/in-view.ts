"use client";

import { useEffect, useState } from "react";
import { findOwnRow } from "@/components/own-row/jump";

/**
 * Room left at the bottom of the screen for the floating row itself, so the
 * reader's row counts as seen only once it is above it rather than under it.
 */
const FLOATING_ROW_PX = 56;

/**
 * Whether the reader's own row on the board is on screen, which is what decides
 * whether the floating copy of it is needed. Being on the page is not enough: a
 * board of a hundred rows holds the reader's at the 31st and still leaves it
 * below the fold, where nothing would say it is there.
 *
 * `onPage` says the board drew the row at all; `key` changes whenever the row
 * may have been redrawn (a page, a sort), so the observer follows the element
 * that is actually there.
 */
export function useOwnRowInView(onPage: boolean, key: string | number) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    // Off the page there is nothing to watch, and the answer below is false
    // whatever the last one was; an observer reports its first reading as
    // soon as it starts, so a stale one never outlives the next.
    if (!onPage) return;
    let observer: IntersectionObserver | null = null;
    // The row is in the DOM once the render that put it on the page commits.
    const frame = requestAnimationFrame(() => {
      const row = findOwnRow();
      if (!row) return;
      observer = new IntersectionObserver(
        ([entry]) => setInView(entry.isIntersecting),
        { rootMargin: `0px 0px -${FLOATING_ROW_PX}px 0px`, threshold: 0.6 },
      );
      observer.observe(row);
    });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [onPage, key]);
  return onPage && inView;
}
