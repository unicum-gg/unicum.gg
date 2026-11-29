"use client";

import { useCallback, useEffect } from "react";
import STORAGE from "@/constants/storage";
import { useCookie } from "@/hooks/use-cookie";

export const SIDEBAR_HIDDEN = "hidden";

/**
 * Whether the reader hid the desktop sidebar, and the setter.
 *
 * What the page draws is keyed on `html[data-sidebar]`, painted before the first
 * frame by `components/document`, so a reader who hid it never watches it
 * appear and vanish. This keeps the attribute in step with the cookie for the
 * rest of the session.
 */
export function useSidebarHidden(): [boolean, (hidden: boolean) => void] {
  const [stored, setStored] = useCookie(STORAGE.COOKIES.SIDEBAR, "");
  const hidden = stored === SIDEBAR_HIDDEN;

  useEffect(() => {
    if (hidden) document.documentElement.dataset.sidebar = SIDEBAR_HIDDEN;
    else delete document.documentElement.dataset.sidebar;
  }, [hidden]);

  const setHidden = useCallback(
    (next: boolean) => setStored(next ? SIDEBAR_HIDDEN : "shown"),
    [setStored],
  );

  return [hidden, setHidden];
}
