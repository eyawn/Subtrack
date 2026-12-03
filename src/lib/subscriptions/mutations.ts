import type { SubscriptionInput } from "@/lib/validation/subscription-schema";
import type { Subscription } from "@/types/subscription";

/**
 * A random unique id. crypto.randomUUID() only exists on secure pages
 * (https or localhost), so fall back to getRandomValues when it's missing —
 * e.g. when testing on a phone via http://192.168.x.x:3000.
 */
export function createSubscriptionId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function createSubscription(input: SubscriptionInput, id: string, now: Date): Subscription {
  const timestamp = now.toISOString();
  return { ...input, id, createdAt: timestamp, updatedAt: timestamp };
}

/** Keeps id and createdAt; replaces everything the user can edit. */
export function updateSubscription(existing: Subscription, input: SubscriptionInput, now: Date): Subscription {
  return { ...existing, ...input, updatedAt: now.toISOString() };
}
