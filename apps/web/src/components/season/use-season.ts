"use client";

import { useCallback, useSyncExternalStore } from "react";
import { Season } from "@unicum.gg/shared";
import STORAGE from "@/constants/storage";

/**
 * The season the pre-paint script in `components/document` put on `<html>`,
 * and whether the reader turned its decorations off.
 *
 * Read from the attributes rather than recomputed, so the snowfall, the toggle
 * and the CSS can never disagree about what day it is: the script decided once,
 * and everything else follows the DOM. Changes are observed on the element, so
 * the toggle in the header and the canvas mounted at the root stay in step.
 */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-season", "data-season-off"],
  });
  return () => observer.disconnect();
}

function readSeason(): Season | null {
  const value = document.documentElement.dataset.season;
  return Object.values(Season).includes(value as Season)
    ? (value as Season)
    : null;
}

const readOff = () => document.documentElement.dataset.seasonOff === "1";

export function useSeason() {
  const season = useSyncExternalStore(subscribe, readSeason, () => null);
  const off = useSyncExternalStore(subscribe, readOff, () => false);

  const setEnabled = useCallback((enabled: boolean) => {
    const dataset = document.documentElement.dataset;
    try {
      if (enabled) localStorage.removeItem(STORAGE.LOCAL_STORAGE.SEASON_OFF);
      else localStorage.setItem(STORAGE.LOCAL_STORAGE.SEASON_OFF, "1");
    } catch {
      // Private mode: the choice lasts the visit, which is still a choice.
    }
    if (enabled) delete dataset.seasonOff;
    else dataset.seasonOff = "1";
  }, []);

  return { season, enabled: season !== null && !off, setEnabled };
}
