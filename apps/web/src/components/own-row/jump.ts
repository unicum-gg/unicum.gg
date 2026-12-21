import PAGINATION from "@/constants/pagination";
import { sharedParamStore } from "@/lib/url-param-store";

/**
 * How long to look for the reader's row once their page was asked for. A page
 * the board has in memory renders on the next frame; one it fetches (the
 * server-cut player board, the Maneuvers board) arrives over the network, and
 * an uncached page of the player board is an ordered scan of the region's
 * players (1.2 s measured in production, several in development).
 */
const FIND_TIMEOUT_MS = 15000;

/**
 * The reader's row on the board itself, never the floating copy of it, and
 * never one the page holds but does not show: a board drawn once per rating
 * metric (the vehicle's top players) highlights the reader in all three, and
 * only the picked one is displayed.
 */
export function findOwnRow(): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>("tr[data-own]")) {
    if (el.closest("[data-own-floating]")) continue;
    if (el.getClientRects().length === 0) continue;
    return el;
  }
  return null;
}

/** How long the row has to stay put before it is scrolled to. */
const SETTLE_MS = 300;

/** How often the page is asked for again while the row has not shown up. */
const REASK_MS = 250;

/**
 * Bring the reader to their own row: `reset` drops whatever filter or sort hid
 * it, `goToPage` moves the board to the page holding it, then this waits for
 * that page to render, scrolls the row to the middle of the screen and flashes
 * it, so the eye lands on it rather than hunting for it.
 *
 * The page is asked for again until the row appears, rather than once: a reset
 * hands the pager a new list, and a pager sends a new list back to page one,
 * which would undo a page set in the same tick. Asking for a page it is
 * already on is a no-op.
 */
export function jumpToOwnRow(goToPage: () => void, reset?: () => void) {
  reset?.();
  const started = performance.now();
  let asked = -Infinity;
  let candidate: HTMLElement | null = null;
  let seenAt = 0;
  const look = () => {
    const now = performance.now();
    if (now - started > FIND_TIMEOUT_MS) return;
    const row = findOwnRow();
    // The first row found can be replaced a moment later (a board that held
    // the whole list while a filter was on goes back to server-cut pages once
    // it is dropped), so it is only acted on once the same element has stayed
    // in the page for a beat.
    if (row && row === candidate && now - seenAt >= SETTLE_MS) {
      row.scrollIntoView({ behavior: "smooth", block: "center" });
      row.animate(
        [
          { backgroundColor: "color-mix(in oklab, var(--brand) 45%, transparent)" },
          { backgroundColor: "transparent" },
        ],
        { duration: 1800, easing: "ease-out" },
      );
      return;
    }
    if (row !== candidate) {
      candidate = row;
      seenAt = now;
    }
    if (!row && now - asked >= REASK_MS) {
      asked = now;
      goToPage();
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

/** The page of a board holding a given place, for a page size or "all". */
export function pageOfRank(rank: number, pageSize: number | "all") {
  return pageSize === "all" ? 1 : Math.ceil(rank / pageSize);
}

/**
 * Move a board paged by `usePagination` to a page, through the pager AND the
 * address bar. The URL is the one both halves of a server-cut board read (the
 * pager adopts it, the row fetch keys on it), and a board whose controls
 * rewrite the query when they change (the Onslaught one) would otherwise drop
 * the page set a moment before; written here, it is written again on every
 * re-ask until the row shows up.
 */
export function goToBoardPage(
  pager: { setPage: (page: number) => void; pageSize: number | "all" },
  rank: number,
) {
  const page = pageOfRank(rank, pager.pageSize);
  pager.setPage(page);
  const store = sharedParamStore(PAGINATION.PARAM);
  const wanted = page > 1 ? String(page) : null;
  if (store.read() !== wanted) store.write(wanted);
}
