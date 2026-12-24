"use client";

import { useEffect } from "react";
import STORAGE from "@/constants/storage";
import { useSession } from "@/lib/auth-client";
import { track } from "@/services/analytics";
import { captureAttribution } from "@/services/analytics/attribution";
import { AnalyticsEvent } from "@/services/analytics/events";

/**
 * How recent an account has to be for this session to be the one that made
 * it. The Wargaming round trip lands back on the site within seconds, so this
 * is margin for a slow sign-in, not a guess at reading time.
 */
const SIGN_UP_WINDOW_MS = 10 * 60_000;

/**
 * The analytics that belong to no single page: where the browser first came
 * from, and the sign-up. Renders nothing.
 *
 * The sign-up is read off the session rather than raised by the auth callback,
 * because the callback is a server redirect with no page of ours to report
 * from: an account whose creation is a few minutes old, seen for the first
 * time in this browser, is the sign-up.
 */
export function AnalyticsTracker() {
  const { data } = useSession();

  useEffect(() => {
    captureAttribution();
  }, []);

  const user = data?.user;
  useEffect(() => {
    if (!user) return;
    const createdAt = new Date(user.createdAt).getTime();
    if (!Number.isFinite(createdAt) || Date.now() - createdAt > SIGN_UP_WINDOW_MS) return;
    try {
      if (localStorage.getItem(STORAGE.LOCAL_STORAGE.ANALYTICS_SIGN_UP_REPORTED) === user.id) return;
      localStorage.setItem(STORAGE.LOCAL_STORAGE.ANALYTICS_SIGN_UP_REPORTED, user.id);
    } catch {
      // Storage refused: report anyway, a duplicate beats a sign-up never seen.
    }
    track(AnalyticsEvent.SignUp, { method: "wargaming" });
  }, [user]);

  return null;
}
