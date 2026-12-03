import { describe, expect, it } from "vitest";
import { assertISODate } from "@/lib/dates/iso-date";
import { DEMO_SUBSCRIPTIONS } from "@/lib/demo/sample-data";
import { saveSubscriptions, storageKey, type KeyValueStorage } from "@/lib/storage/subscription-storage";
import { createSubscriptionStore, WORKSPACE_KEY, type StoreState } from "@/lib/storage/subscription-store";
import { createSubscriptionId } from "@/lib/subscriptions/mutations";
import type { SubscriptionInput } from "@/lib/validation/subscription-schema";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  let failWrites = false;
  const storage: KeyValueStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      if (failWrites) throw new Error("QuotaExceededError");
      data.set(key, value);
    },
  };
  return { storage, data, failNextWrites: () => (failWrites = true) };
}

const NOW = new Date("2026-12-03T18:00:00.000Z");

function setup(initial: Record<string, string> = {}) {
  const mem = memoryStorage(initial);
  let nextId = 1;
  const store = createSubscriptionStore(() => mem.storage, { now: () => NOW, createId: () => `id-${nextId++}` });
  let renders = 0;
  store.subscribe(() => (renders += 1)); // like a component mounting
  return { ...mem, store, renders: () => renders };
}

function ready(state: StoreState) {
  if (state.status !== "ready") throw new Error(`expected ready, got ${state.status}`);
  return state;
}

const input: SubscriptionInput = {
  name: "Gym",
  amountMinor: 2500,
  currency: "CAD",
  billingCycle: "monthly",
  category: "Health",
  billingAnchorDate: assertISODate("2026-12-01"),
  status: "active",
  websiteUrl: null,
  notes: null,
  reminderDaysBefore: null,
};

describe("subscription store: loading", () => {
  it("reports loading on the server and before anything subscribes", () => {
    const store = createSubscriptionStore(() => {
      throw new Error("storage must not be touched yet");
    });
    expect(store.getSnapshot()).toEqual({ status: "loading" });
    expect(store.getServerSnapshot()).toEqual({ status: "loading" });
  });

  it("starts first-time visitors in the demo with sample data, without writing anything", () => {
    const { store, data } = setup();
    expect(ready(store.getSnapshot())).toMatchObject({ workspace: "demo", warning: null });
    expect(ready(store.getSnapshot()).subscriptions).toHaveLength(DEMO_SUBSCRIPTIONS.length);
    expect(data.size).toBe(0);
  });

  it("loads previously saved data instead of sample data", () => {
    const mem = memoryStorage();
    saveSubscriptions(mem.storage, "demo", DEMO_SUBSCRIPTIONS.slice(0, 2));
    const { store } = setup(Object.fromEntries(mem.data));
    expect(ready(store.getSnapshot()).subscriptions).toHaveLength(2);
  });

  it("reopens the workspace the user last chose", () => {
    const { store } = setup({ [WORKSPACE_KEY]: "personal" });
    expect(ready(store.getSnapshot())).toMatchObject({ workspace: "personal", subscriptions: [] });
  });

  it("warns and backs up when saved data is unreadable, without overwriting it", () => {
    const { store, data } = setup({ [WORKSPACE_KEY]: "personal", [storageKey("personal")]: "{broken" });
    const state = ready(store.getSnapshot());
    expect(state.subscriptions).toEqual([]);
    expect(state.warning).toContain("backup");
    expect(data.get(storageKey("personal"))).toBe("{broken");
    expect(data.get(`${storageKey("personal")}:backup`)).toBe("{broken");
  });

  it("warns when some saved entries were skipped", () => {
    const raw = JSON.stringify({ version: 1, subscriptions: [DEMO_SUBSCRIPTIONS[0], { bad: true }] });
    const { store } = setup({ [storageKey("demo")]: raw });
    const state = ready(store.getSnapshot());
    expect(state.subscriptions).toHaveLength(1);
    expect(state.warning).toContain("1 saved subscription couldn't be read and was skipped");
    store.actions.dismissWarning();
    expect(ready(store.getSnapshot()).warning).toBeNull();
  });
});

describe("subscription store: changes", () => {
  it("adds a subscription with an id and timestamps, saves it, and re-renders", () => {
    const { store, data, renders } = setup({ [WORKSPACE_KEY]: "personal" });
    expect(store.actions.add(input)).toEqual({ ok: true });
    const [added] = ready(store.getSnapshot()).subscriptions;
    expect(added).toEqual({ ...input, id: "id-1", createdAt: NOW.toISOString(), updatedAt: NOW.toISOString() });
    expect(JSON.parse(data.get(storageKey("personal")) ?? "{}").subscriptions).toHaveLength(1);
    expect(renders()).toBe(1);
  });

  it("updates, changes status, and removes by id", () => {
    const { store } = setup({ [WORKSPACE_KEY]: "personal" });
    store.actions.add(input);
    expect(store.actions.update("id-1", { ...input, name: "Gym Plus" })).toEqual({ ok: true });
    expect(store.actions.setStatus("id-1", "paused")).toEqual({ ok: true });
    expect(ready(store.getSnapshot()).subscriptions[0]).toMatchObject({ name: "Gym Plus", status: "paused", id: "id-1" });
    expect(store.actions.remove("id-1")).toEqual({ ok: true });
    expect(ready(store.getSnapshot()).subscriptions).toEqual([]);
  });

  it("reports missing ids instead of silently doing nothing", () => {
    const { store } = setup();
    expect(store.actions.update("nope", input)).toMatchObject({ ok: false });
    expect(store.actions.setStatus("nope", "paused")).toMatchObject({ ok: false });
    expect(store.actions.remove("nope")).toMatchObject({ ok: false });
  });

  it("leaves the screen unchanged when saving fails", () => {
    const { store, failNextWrites, renders } = setup();
    const before = store.getSnapshot();
    failNextWrites();
    expect(store.actions.add(input)).toMatchObject({ ok: false, reason: expect.stringContaining("Couldn't save") });
    expect(store.getSnapshot()).toBe(before);
    expect(renders()).toBe(0);
  });
});

describe("subscription store: demo vs personal", () => {
  it("never lets demo changes touch personal data", () => {
    const { store, data } = setup({ [WORKSPACE_KEY]: "personal" });
    store.actions.add(input);
    const personalBefore = data.get(storageKey("personal"));

    store.actions.switchWorkspace("demo");
    store.actions.remove(DEMO_SUBSCRIPTIONS[0]?.id ?? "");
    store.actions.resetDemo();

    expect(data.get(storageKey("personal"))).toBe(personalBefore);
    expect(data.get(WORKSPACE_KEY)).toBe("demo");
  });

  it("resets the demo back to the sample data", () => {
    const { store } = setup();
    store.actions.remove(DEMO_SUBSCRIPTIONS[0]?.id ?? "");
    expect(ready(store.getSnapshot()).subscriptions).toHaveLength(DEMO_SUBSCRIPTIONS.length - 1);
    expect(store.actions.resetDemo()).toEqual({ ok: true });
    expect(ready(store.getSnapshot()).subscriptions).toHaveLength(DEMO_SUBSCRIPTIONS.length);
  });

  it("refuses to reset when in the personal workspace", () => {
    const { store } = setup({ [WORKSPACE_KEY]: "personal" });
    expect(store.actions.resetDemo()).toMatchObject({ ok: false });
  });
});

describe("createSubscriptionId", () => {
  it("returns unique ids", () => {
    const ids = new Set(Array.from({ length: 100 }, () => createSubscriptionId()));
    expect(ids.size).toBe(100);
  });
});
