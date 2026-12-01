"use client";

import Cookies from "js-cookie";
import { useCallback, useEffect, useMemo } from "react";
import STORAGE from "@/constants/storage";
import { useCookie } from "@/hooks/use-cookie";

/**
 * The sidebar groups the reader folded, and the toggle.
 *
 * Kept in a cookie and mirrored onto `html[data-sidebar-collapsed]` (painted
 * before the first frame by `components/document`), which the folding is keyed
 * on in CSS, so a folded group is folded from the first frame rather than
 * snapping shut once React has read the cookie.
 */
export function useCollapsedGroups(): [Set<string>, (id: string) => void] {
  const [stored, setStored] = useCookie(STORAGE.COOKIES.SIDEBAR_COLLAPSED, "");
  const collapsed = useMemo(
    () => new Set(stored.split(" ").filter(Boolean)),
    [stored],
  );

  useEffect(() => {
    document.documentElement.dataset.sidebarCollapsed = stored;
  }, [stored]);

  const toggle = useCallback(
    (id: string) => {
      // Read from the cookie rather than the render's set, so two toggles in
      // one tick both land instead of the second overwriting the first.
      const current = Cookies.get(STORAGE.COOKIES.SIDEBAR_COLLAPSED) ?? "";
      const next = new Set(current.split(" ").filter(Boolean));
      if (next.has(id)) next.delete(id);
      else next.add(id);
      setStored([...next].join(" "));
    },
    [setStored],
  );

  return [collapsed, toggle];
}
