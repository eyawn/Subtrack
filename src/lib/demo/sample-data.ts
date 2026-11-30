import { assertISODate } from "@/lib/dates/iso-date";
import type { Subscription } from "@/types/subscription";

/**
 * SAMPLE DATA — fictional services and made-up amounts for the demo.
 * No real companies, URLs, or personal information.
 *
 * Kept in its own module (and with "demo-" ids) so it never mixes with a
 * real user's data once persistence arrives in Phase 2.
 */
const SAMPLE_TIMESTAMP = "2026-01-01T12:00:00.000Z";

function sample(fields: Omit<Subscription, "createdAt" | "updatedAt" | "websiteUrl" | "notes" | "reminderDaysBefore"> &
  Partial<Pick<Subscription, "notes" | "reminderDaysBefore">>): Subscription {
  return {
    websiteUrl: null,
    notes: null,
    reminderDaysBefore: null,
    createdAt: SAMPLE_TIMESTAMP,
    updatedAt: SAMPLE_TIMESTAMP,
    ...fields,
  };
}

export const DEMO_SUBSCRIPTIONS: readonly Subscription[] = [
  sample({
    id: "demo-streambox",
    name: "StreamBox Premium",
    amountMinor: 1699,
    currency: "CAD",
    billingCycle: "monthly",
    category: "Entertainment",
    billingAnchorDate: assertISODate("2025-03-14"),
    status: "active",
    reminderDaysBefore: 2,
  }),
  sample({
    id: "demo-codeforge",
    name: "CodeForge Pro",
    amountMinor: 11900,
    currency: "USD",
    billingCycle: "yearly",
    category: "Software",
    billingAnchorDate: assertISODate("2025-12-05"),
    status: "active",
    notes: "Billed in US dollars. Annual plan — decide before renewal whether the free tier is enough.",
    reminderDaysBefore: 7,
  }),
  sample({
    id: "demo-pulsefit",
    name: "PulseFit Studio",
    amountMinor: 1200,
    currency: "CAD",
    billingCycle: "weekly",
    category: "Health",
    billingAnchorDate: assertISODate("2026-01-06"),
    status: "active",
  }),
  sample({
    id: "demo-northgrid",
    name: "Northgrid Hydro",
    amountMinor: 8450,
    currency: "CAD",
    billingCycle: "monthly",
    category: "Utilities",
    // Anchored on the 31st: shows end-of-month handling (Feb 28, Apr 30, …).
    billingAnchorDate: assertISODate("2025-01-31"),
    status: "active",
  }),
  sample({
    id: "demo-cloudvault",
    name: "CloudVault Storage",
    amountMinor: 279,
    currency: "CAD",
    billingCycle: "monthly",
    category: "Software",
    billingAnchorDate: assertISODate("2024-08-20"),
    status: "active",
  }),
  sample({
    id: "demo-notely",
    name: "Notely Free",
    amountMinor: 0,
    currency: "CAD",
    billingCycle: "monthly",
    category: "Software",
    billingAnchorDate: assertISODate("2025-06-01"),
    status: "active",
    notes: "Free plan. Tracked so it's easy to notice if it ever starts charging.",
  }),
  sample({
    id: "demo-lingualeap",
    name: "LinguaLeap",
    amountMinor: 1299,
    currency: "CAD",
    billingCycle: "monthly",
    category: "Education",
    billingAnchorDate: assertISODate("2025-09-10"),
    status: "paused",
    notes: "Paused in SubTrack only — check the LinguaLeap account to confirm billing actually stopped.",
  }),
  sample({
    id: "demo-riverside",
    name: "Riverside Community Library Plus Membership — Digital Lending & Weekend Workshops",
    amountMinor: 4500,
    currency: "CAD",
    billingCycle: "yearly",
    category: "Education",
    billingAnchorDate: assertISODate("2024-02-29"),
    status: "active",
  }),
  sample({
    id: "demo-tuneline",
    name: "Tuneline Family",
    amountMinor: 2299,
    currency: "CAD",
    billingCycle: "monthly",
    category: "Entertainment",
    billingAnchorDate: assertISODate("2024-11-02"),
    status: "cancelled",
  }),
];
