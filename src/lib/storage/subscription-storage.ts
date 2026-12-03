import { z } from "zod";
import { storedSubscriptionSchema } from "@/lib/validation/subscription-schema";
import type { Subscription } from "@/types/subscription";

/**
 * Two separate "workspaces" in the browser, so the demo can never touch real data:
 *   demo     → sample data a visitor can play with and reset
 *   personal → the user's own subscriptions
 */
export type Workspace = "demo" | "personal";

/** Bump this if the saved shape ever changes, and add a migration. */
export const STORAGE_VERSION = 1;

export function storageKey(workspace: Workspace): string {
  return `subtrack:v${STORAGE_VERSION}:${workspace}`;
}

/** The two methods we need from window.localStorage. Tests pass a fake. */
export type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

/** Saved data is wrapped in an "envelope" that records its version. */
const envelopeSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  subscriptions: z.array(z.unknown()), // each item is checked separately below
});

export type LoadResult =
  | { status: "empty" } // nothing saved yet
  | { status: "loaded"; subscriptions: Subscription[]; skippedCount: number }
  | { status: "unreadable"; reason: string }; // left untouched in storage

/**
 * Reads and validates saved subscriptions. Never throws.
 * Invalid entries are skipped and counted rather than crashing the app;
 * if the whole thing can't be understood, we report it instead of guessing.
 */
export function loadSubscriptions(storage: KeyValueStorage, workspace: Workspace): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(storageKey(workspace));
  } catch {
    return { status: "unreadable", reason: "Browser storage isn't available." };
  }
  if (raw === null) return { status: "empty" };

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: "unreadable", reason: "Saved data is damaged and can't be read." };
  }

  const envelope = envelopeSchema.safeParse(data);
  if (!envelope.success) {
    return { status: "unreadable", reason: "Saved data is in a format this version doesn't recognize." };
  }

  const subscriptions: Subscription[] = [];
  const seenIds = new Set<string>();
  let skippedCount = 0;

  for (const item of envelope.data.subscriptions) {
    const parsed = storedSubscriptionSchema.safeParse(item);
    if (parsed.success && !seenIds.has(parsed.data.id)) {
      seenIds.add(parsed.data.id);
      subscriptions.push(parsed.data);
    } else {
      skippedCount += 1; // invalid or duplicate id
    }
  }

  return { status: "loaded", subscriptions, skippedCount };
}

export type SaveResult = { ok: true } | { ok: false; reason: string };

/** Writes the full list. Never throws (storage can be full or disabled). */
export function saveSubscriptions(
  storage: KeyValueStorage,
  workspace: Workspace,
  subscriptions: readonly Subscription[],
): SaveResult {
  try {
    storage.setItem(storageKey(workspace), JSON.stringify({ version: STORAGE_VERSION, subscriptions }));
    return { ok: true };
  } catch {
    return { ok: false, reason: "Couldn't save. Browser storage may be full or turned off." };
  }
}

/**
 * Copies whatever is currently saved to a backup key. Call this before
 * overwriting data that was unreadable or had skipped entries, so nothing
 * is ever silently lost.
 */
export function backupRawData(storage: KeyValueStorage, workspace: Workspace): boolean {
  try {
    const raw = storage.getItem(storageKey(workspace));
    if (raw === null) return false;
    storage.setItem(`${storageKey(workspace)}:backup`, raw);
    return true;
  } catch {
    return false;
  }
}