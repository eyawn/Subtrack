import type { ISODate } from "@/lib/dates/iso-date";
import type { Currency } from "@/lib/money/currency";

// `as const` arrays are the single source of truth: the TypeScript union types,
// the UI option lists, and (from Phase 2) the Zod schemas are all derived from them.

export const BILLING_CYCLES = ["weekly", "monthly", "yearly"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const BILLING_CYCLE_LABELS: Readonly<Record<BillingCycle, string>> = {
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

export const CATEGORIES = ["Entertainment", "Software", "Utilities", "Health", "Education", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const SUBSCRIPTION_STATUSES = ["active", "paused", "cancelled"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const STATUS_LABELS: Readonly<Record<SubscriptionStatus, string>> = {
  active: "Active",
  paused: "Paused",
  cancelled: "Cancelled",
};

/**
 * A tracked recurring payment.
 *
 * Note what is *not* here: no "nextPaymentDate". It is always derived from
 * `billingAnchorDate` + `billingCycle` + today, so it can never go stale.
 */
export interface Subscription {
  id: string;
  name: string;
  /** Integer minor units (cents). Never a float. */
  amountMinor: number;
  currency: Currency;
  billingCycle: BillingCycle;
  category: Category;
  /** The original first/reference billing date; recurrences are computed from it. */
  billingAnchorDate: ISODate;
  /** Tracking status inside SubTrack only — it does not change the real service. */
  status: SubscriptionStatus;
  websiteUrl: string | null;
  notes: string | null;
  reminderDaysBefore: number | null;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
}
