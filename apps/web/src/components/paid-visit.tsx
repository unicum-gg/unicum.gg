"use client";

import { useEffect } from "react";
import STORAGE from "@/constants/storage";
import { usePathname } from "@/hooks/use-pathname";
import { hasClickId, isPlayerProfile } from "@/lib/paid-visit";

const KEY = STORAGE.SESSION_STORAGE.PAID_VISIT;

/** Tell the counter about one step, and never let it break a page. */
function report(step: "arrival" | "profile"): void {
  const body = JSON.stringify({ step });
  // `sendBeacon` so the report survives the visitor navigating away in the same
  // tick, which is precisely the visit this is trying to count. It is queued by
  // the browser rather than awaited, so it cannot delay a render either.
  try {
    if (navigator.sendBeacon?.(
      "/api/internal/usage/ad-visit",
      new Blob([body], { type: "application/json" }),
    )) return;
  } catch {
    /* fall through to fetch */
  }
  void fetch("/api/internal/usage/ad-visit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {
    /* a lost tally is cheaper than a broken page */
  });
}

/**
 * Count what a visit arriving from a Google Ads click does, in two numbers.
 *
 * Google reports the clicks it billed and nothing about what happened next, and
 * this site deliberately carries no Google tag and no consent manager to hang
 * one off (see `components/script`), so the only place that answer can come
 * from is here. Two counters: the visit arrived, and the visit opened a
 * player's profile. The ratio between them is what decides whether the landing
 * page answers the ad, which until now was an argument from taste.
 *
 * It stores no click id, no visitor and no session beyond a flag in this tab
 * saying how far this visit has been counted, which is what keeps it out of
 * consent entirely, on the same reasoning as the creator-link counter in
 * `@unicum.gg/core/partners/hits`.
 *
 * Mounted once, globally, rather than on the pages it watches: the profile is
 * reached by client navigation from the landing page, so a component on the
 * profile would have to be told where the reader came from, and the flag this
 * already keeps is that answer.
 */
export function PaidVisit() {
  const pathname = usePathname();

  useEffect(() => {
    let state: string | null = null;
    try {
      state = sessionStorage.getItem(KEY);
    } catch {
      // Private browsing and a few embedded webviews refuse the store. Nothing
      // to count then: without somewhere to remember the arrival, the second
      // half of the pair could never be attributed to it anyway.
      return;
    }

    if (state === null) {
      if (!hasClickId(window.location.search)) return;
      try {
        sessionStorage.setItem(KEY, "pending");
      } catch {
        return;
      }
      report("arrival");
      state = "pending";
    }

    // The arrival can land ON a profile (a future ad pointing straight at one),
    // so this is checked in the same pass rather than only on a later
    // navigation.
    if (state === "pending" && isPlayerProfile(pathname)) {
      try {
        sessionStorage.setItem(KEY, "spent");
      } catch {
        return;
      }
      report("profile");
    }
  }, [pathname]);

  return null;
}
