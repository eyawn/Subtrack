import { DEMO_SUBSCRIPTIONS } from "@/lib/demo/sample-data";
import { createSubscription, createSubscriptionId, updateSubscription } from "@/lib/subscriptions/mutations";
import type { SubscriptionInput } from "@/lib/validation/subscription-schema";
import type { Subscription, SubscriptionStatus } from "@/types/subscription";
import {
  backupRawData,
  loadSubscriptions,
  saveSubscriptions,
  type KeyValueStorage,
  type Workspace,
} from "./subscription-storage";

export type StoreState =
  | { status: "loading" }
  | {
      status: "ready";
      workspace: Workspace;
      subscriptions: readonly Subscription[];
      /** Shown to the user when saved data couldn't be fully read. */
      warning: string | null;
    };

export type ActionResult = { ok: true } | { ok: false; reason: string };

/** Remembers which workspace (demo or personal) the user last chose. */
export const WORKSPACE_KEY = "subtrack:v1:workspace";

const LOADING: StoreState = { status: "loading" };

interface StoreOptions {
  now?: () => Date;
  createId?: () => string;
}

/**
 * Holds the subscription list in memory and keeps it in sync with storage.
 *
 * Rules that protect the user's data:
 * 1. Nothing is read until the first component subscribes (i.e. in the
 *    browser, never on the server).
 * 2. Nothing is written until the user actually changes something — so the
 *    starting sample data can never overwrite saved data.
 * 3. The in-memory list only changes after a save succeeds, so what you see
 *    always matches what is stored.
 */
export function createSubscriptionStore(getStorage: () => KeyValueStorage, options: StoreOptions = {}) {
  const now = options.now ?? (() => new Date());
  const createId = options.createId ?? createSubscriptionId;

  let state: StoreState = LOADING;
  const listeners = new Set<() => void>();

  /** Replace the state and tell every subscribed component to re-render. */
  function emit(next: StoreState) {
    state = next;
    for (const listener of listeners) listener();
  }

  function readWorkspace(): Workspace {
    try {
      return getStorage().getItem(WORKSPACE_KEY) === "personal" ? "personal" : "demo";
    } catch {
      return "demo";
    }
  }

  function load(workspace: Workspace): StoreState {
    const storage = getStorage();
    const result = loadSubscriptions(storage, workspace);

    if (result.status === "empty") {
      // First visit: the demo starts with sample data, "My data" starts empty.
      const subscriptions = workspace === "demo" ? DEMO_SUBSCRIPTIONS : [];
      return { status: "ready", workspace, subscriptions, warning: null };
    }

    if (result.status === "loaded" && result.skippedCount === 0) {
      return { status: "ready", workspace, subscriptions: result.subscriptions, warning: null };
    }

    // Something couldn't be read: keep a copy before anything can overwrite it.
    backupRawData(storage, workspace);

    if (result.status === "loaded") {
      const count = result.skippedCount;
      const warning = `${count} saved ${count === 1 ? "subscription" : "subscriptions"} couldn't be read and ${
        count === 1 ? "was" : "were"
      } skipped. A backup copy of the original data was kept.`;
      return { status: "ready", workspace, subscriptions: result.subscriptions, warning };
    }

    const warning = `${result.reason} A backup copy was kept, and you're starting with an empty list.`;
    return { status: "ready", workspace, subscriptions: [], warning };
  }

  function ensureLoaded() {
    if (state.status === "loading") state = load(readWorkspace());
  }

  /**
   * Every change goes through here: compute the new list, save it, and only
   * then update what's on screen. `change` returns null if the target is missing.
   */
  function commit(change: (current: readonly Subscription[]) => readonly Subscription[] | null): ActionResult {
    ensureLoaded();
    if (state.status !== "ready") return { ok: false, reason: "Still loading. Try again in a moment." };

    const next = change(state.subscriptions);
    if (next === null) return { ok: false, reason: "That subscription no longer exists." };

    const saved = saveSubscriptions(getStorage(), state.workspace, next);
    if (!saved.ok) return saved;

    emit({ ...state, subscriptions: next });
    return { ok: true };
  }

  /** Applies `edit` to one subscription, or returns null if the id isn't found. */
  function editOne(id: string, edit: (subscription: Subscription) => Subscription) {
    return (list: readonly Subscription[]) =>
      list.some((s) => s.id === id) ? list.map((s) => (s.id === id ? edit(s) : s)) : null;
  }

  const actions = {
    add(input: SubscriptionInput): ActionResult {
      return commit((list) => [...list, createSubscription(input, createId(), now())]);
    },

    update(id: string, input: SubscriptionInput): ActionResult {
      return commit(editOne(id, (s) => updateSubscription(s, input, now())));
    },

    setStatus(id: string, status: SubscriptionStatus): ActionResult {
      return commit(editOne(id, (s) => ({ ...s, status, updatedAt: now().toISOString() })));
    },

    remove(id: string): ActionResult {
      return commit((list) => (list.some((s) => s.id === id) ? list.filter((s) => s.id !== id) : null));
    },

    /** Puts the original sample data back. Only allowed in the demo workspace. */
    resetDemo(): ActionResult {
      ensureLoaded();
      if (state.status !== "ready" || state.workspace !== "demo") {
        return { ok: false, reason: "Reset is only available in the demo." };
      }
      return commit(() => DEMO_SUBSCRIPTIONS);
    },

    switchWorkspace(workspace: Workspace): void {
      try {
        getStorage().setItem(WORKSPACE_KEY, workspace);
      } catch {
        // Storage unavailable: still switch for this visit.
      }
      emit(load(workspace));
    },

    dismissWarning(): void {
      if (state.status === "ready" && state.warning) emit({ ...state, warning: null });
    },
  };

  return {
    /** Called by React when a component starts listening. Loads on first use. */
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      ensureLoaded();
      return () => listeners.delete(listener);
    },
    getSnapshot: (): StoreState => state,
    /** On the server (and during hydration) we always report "loading". */
    getServerSnapshot: (): StoreState => LOADING,
    actions,
  };
}

export type SubscriptionStore = ReturnType<typeof createSubscriptionStore>;