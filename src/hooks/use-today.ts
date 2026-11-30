"use client";

import { useSyncExternalStore } from "react";
import { getLocalISODate, type ISODate } from "@/lib/dates/iso-date";

/*
 * Why a hook for "today"?
 * The server doesn't know the visitor's time zone: at 11 p.m. in Toronto it is
 * already tomorrow in UTC. If the server rendered dates and the browser
 * re-rendered them differently, React would report a hydration mismatch.
 *
 * useSyncExternalStore lets us say "on the server (and during hydration) the
 * value is null", then switch to the browser's local date right after. The
 * component shows a loading state for that first instant.
 *
 * It re-checks every minute and when the tab becomes visible, so a tab left
 * open past midnight rolls over to the new day.
 */
function subscribe(onChange: () => void): () => void {
  const interval = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// Returns a string, so React sees the same value until the date actually changes.
const getSnapshot = (): ISODate => getLocalISODate();
const getServerSnapshot = (): null => null;

export function useToday(): ISODate | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
