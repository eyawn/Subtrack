import { describe, expect, it } from "vitest";
import { DEMO_SUBSCRIPTIONS } from "@/lib/demo/sample-data";
import {
  backupRawData,
  loadSubscriptions,
  saveSubscriptions,
  storageKey,
  type KeyValueStorage,
} from "@/lib/storage/subscription-storage";

/** A tiny in-memory stand-in for window.localStorage. */
function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, String(value)),
  };
}

function throwingStorage(): KeyValueStorage {
  const fail = () => {
    throw new Error("QuotaExceededError");
  };
  return { getItem: fail, setItem: fail };
}

const sample = DEMO_SUBSCRIPTIONS.slice(0, 3);

describe("subscription storage", () => {
  it("reports empty when nothing has been saved", () => {
    expect(loadSubscriptions(memoryStorage(), "personal")).toEqual({ status: "empty" });
  });

  it("saves and loads the same subscriptions", () => {
    const storage = memoryStorage();
    expect(saveSubscriptions(storage, "personal", sample)).toEqual({ ok: true });
    expect(loadSubscriptions(storage, "personal")).toEqual({ status: "loaded", subscriptions: sample, skippedCount: 0 });
  });

  it("keeps demo and personal data under separate keys", () => {
    const storage = memoryStorage();
    saveSubscriptions(storage, "demo", DEMO_SUBSCRIPTIONS);
    saveSubscriptions(storage, "personal", []);
    expect(storageKey("demo")).toBe("subtrack:v1:demo");
    expect(storageKey("personal")).toBe("subtrack:v1:personal");
    expect(loadSubscriptions(storage, "personal")).toMatchObject({ status: "loaded", subscriptions: [] });
    expect(loadSubscriptions(storage, "demo")).toMatchObject({ status: "loaded", skippedCount: 0 });
  });

  it("reports damaged JSON as unreadable instead of throwing", () => {
    const storage = memoryStorage({ "subtrack:v1:personal": "{not json" });
    expect(loadSubscriptions(storage, "personal")).toMatchObject({ status: "unreadable" });
  });

  it.each<[string, unknown]>([
    ["an array", []],
    ["a newer version", { version: 2, subscriptions: [] }],
    ["missing list", { version: 1 }],
    ["null", null],
  ])("reports %s as unreadable", (_label, value) => {
    const storage = memoryStorage({ "subtrack:v1:personal": JSON.stringify(value) });
    expect(loadSubscriptions(storage, "personal")).toMatchObject({ status: "unreadable" });
  });

  it("skips invalid and duplicate entries, keeping the valid ones", () => {
    const [first, second] = sample;
    const stored = {
      version: 1,
      subscriptions: [first, { ...second, amountMinor: "oops" }, "garbage", first, second],
    };
    const storage = memoryStorage({ "subtrack:v1:personal": JSON.stringify(stored) });
    expect(loadSubscriptions(storage, "personal")).toEqual({
      status: "loaded",
      subscriptions: [first, second],
      skippedCount: 3,
    });
  });

  it("never throws when storage itself fails", () => {
    expect(loadSubscriptions(throwingStorage(), "personal")).toMatchObject({ status: "unreadable" });
    expect(saveSubscriptions(throwingStorage(), "personal", sample)).toMatchObject({ ok: false });
    expect(backupRawData(throwingStorage(), "personal")).toBe(false);
  });

  it("backs up raw data before it gets overwritten", () => {
    const storage = memoryStorage({ "subtrack:v1:personal": "{damaged" });
    expect(backupRawData(storage, "personal")).toBe(true);
    expect(storage.data.get("subtrack:v1:personal:backup")).toBe("{damaged");
    expect(backupRawData(memoryStorage(), "personal")).toBe(false); // nothing to back up
  });
});
