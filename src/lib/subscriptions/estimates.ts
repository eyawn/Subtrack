import { compareCurrencies, type Currency } from "@/lib/money/currency";
import type { BillingCycle, Category, Subscription } from "@/types/subscription";

/**
 * Normalized estimates
 * --------------------
 * These answer "on average, what does this cost per month / per year?".
 * They are NOT the amount charged in any specific calendar month: a yearly
 * plan charges once, and a weekly bill charges 4 or 5 times depending on the month.
 *
 * Precision strategy: the yearly figure is always an exact integer
 * (amount × 52, × 12, or × 1). Monthly = yearly ÷ 12 may be fractional, so we
 * sum yearly integers first and divide once, then round only at display time.
 */
const PAYMENTS_PER_YEAR: Readonly<Record<BillingCycle, number>> = {
  weekly: 52,
  monthly: 12,
  yearly: 1,
};

type Billable = Pick<Subscription, "amountMinor" | "billingCycle">;

/** Exact integer, in minor units. */
export function yearlyEstimateMinor(subscription: Billable): number {
  return subscription.amountMinor * PAYMENTS_PER_YEAR[subscription.billingCycle];
}

/** May be fractional (e.g. weekly 10.00 → 4333.33… cents). Round only for display. */
export function monthlyEstimateMinor(subscription: Billable): number {
  return yearlyEstimateMinor(subscription) / 12;
}

/** Only active subscriptions count toward spending estimates and upcoming payments. */
export function isActive(subscription: Pick<Subscription, "status">): boolean {
  return subscription.status === "active";
}

export interface CurrencyEstimate {
  currency: Currency;
  yearlyMinor: number;
  monthlyMinor: number;
  activeCount: number;
}

/**
 * One total per currency. Different currencies are never added together,
 * because there is no conversion rate in this app.
 */
export function estimateTotalsByCurrency(subscriptions: readonly Subscription[]): CurrencyEstimate[] {
  const totals = new Map<Currency, { yearlyMinor: number; activeCount: number }>();

  for (const subscription of subscriptions) {
    if (!isActive(subscription)) continue;
    const entry = totals.get(subscription.currency) ?? { yearlyMinor: 0, activeCount: 0 };
    entry.yearlyMinor += yearlyEstimateMinor(subscription);
    entry.activeCount += 1;
    totals.set(subscription.currency, entry);
  }

  return [...totals.entries()]
    .sort(([a], [b]) => compareCurrencies(a, b))
    .map(([currency, { yearlyMinor, activeCount }]) => ({
      currency,
      yearlyMinor,
      monthlyMinor: yearlyMinor / 12,
      activeCount,
    }));
}

export interface CategorySpending {
  category: Category;
  monthlyMinor: number;
  activeCount: number;
}

export interface CurrencyCategoryBreakdown {
  currency: Currency;
  totalMonthlyMinor: number;
  /** Largest first. Only categories with at least one active subscription. */
  categories: CategorySpending[];
}

/** Normalized monthly spending per category, separated by currency. */
export function categorySpendingByCurrency(subscriptions: readonly Subscription[]): CurrencyCategoryBreakdown[] {
  const byCurrency = new Map<Currency, Map<Category, { yearlyMinor: number; activeCount: number }>>();

  for (const subscription of subscriptions) {
    if (!isActive(subscription)) continue;
    const categories = byCurrency.get(subscription.currency) ?? new Map();
    const entry = categories.get(subscription.category) ?? { yearlyMinor: 0, activeCount: 0 };
    entry.yearlyMinor += yearlyEstimateMinor(subscription);
    entry.activeCount += 1;
    categories.set(subscription.category, entry);
    byCurrency.set(subscription.currency, categories);
  }

  return [...byCurrency.entries()]
    .sort(([a], [b]) => compareCurrencies(a, b))
    .map(([currency, categories]) => {
      const rows: CategorySpending[] = [...categories.entries()]
        .map(([category, { yearlyMinor, activeCount }]) => ({
          category,
          monthlyMinor: yearlyMinor / 12,
          activeCount,
        }))
        .sort((a, b) => b.monthlyMinor - a.monthlyMinor || a.category.localeCompare(b.category));
      return {
        currency,
        totalMonthlyMinor: rows.reduce((sum, row) => sum + row.monthlyMinor, 0),
        categories: rows,
      };
    });
}
