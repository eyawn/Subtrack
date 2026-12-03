"use client";

import { useSyncExternalStore } from "react";
import { createSubscriptionStore, type StoreState } from "@/lib/storage/subscription-store";

// One shared store for the whole app. `() => window.localStorage` is only
// called once a component subscribes, which only happens in the browser.
const store = createSubscriptionStore(() => window.localStorage);

/** Add, edit, delete, reset, … Safe to call from event handlers. */
export const subscriptionActions = store.actions;

/** The current list (or "loading"). Re-renders the component when it changes. */
export function useSubscriptions(): StoreState {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}
