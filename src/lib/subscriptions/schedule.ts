import { compareISODate, type ISODate } from "@/lib/dates/iso-date";
import { nextOccurrenceOnOrAfter, occurrencesBetween, upcomingWindow } from "@/lib/dates/recurrence";
import { compareCurrencies, type Currency } from "@/lib/money/currency";
import type { Category, Subscription, SubscriptionStatus } from "@/types/subscription";
import { isActive } from "./estimates";

export const UPCOMING_WINDOW_DAYS = 30;

/**
 * Next scheduled payment on or after `today`, or null for paused/cancelled
 * subscriptions (SubTrack isn't tracking them, so it schedules nothing).
 */
export function nextPaymentDate(subscription: Subscription, today: ISODate): ISODate | null {
  if (!isActive(subscription)) return null;
  return nextOccurrenceOnOrAfter(subscription.billingAnchorDate, subscription.billingCycle, today);
}

export interface UpcomingPayment {
  /** Stable and unique per occurrence; reused later for calendar-export UIDs. */
  key: string;
  subscriptionId: string;
  name: string;
  category: Category;
  currency: Currency;
  amountMinor: number;
  date: ISODate;
}

/**
 * Every scheduled occurrence of every active subscription in the window
 * today … today + (days − 1). A weekly bill can appear several times.
 * These are *scheduled* dates — the app does not know whether a charge succeeded.
 */
export function upcomingPayments(
  subscriptions: readonly Subscription[],
  today: ISODate,
  days: number = UPCOMING_WINDOW_DAYS,
): UpcomingPayment[] {
  const { start, end } = upcomingWindow(today, days);
  const payments: UpcomingPayment[] = [];

  for (const subscription of subscriptions) {
    if (!isActive(subscription)) continue;
    for (const date of occurrencesBetween(subscription.billingAnchorDate, subscription.billingCycle, start, end)) {
      payments.push({
        key: `${subscription.id}:${date}`,
        subscriptionId: subscription.id,
        name: subscription.name,
        category: subscription.category,
        currency: subscription.currency,
        amountMinor: subscription.amountMinor,
        date,
      });
    }
  }

  return payments.sort(
    (a, b) => compareISODate(a.date, b.date) || a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

export interface UpcomingTotal {
  currency: Currency;
  totalMinor: number;
  count: number;
}

/** Sum of the actual scheduled amounts in the window, per currency (not an estimate). */
export function upcomingTotalsByCurrency(payments: readonly UpcomingPayment[]): UpcomingTotal[] {
  const totals = new Map<Currency, UpcomingTotal>();
  for (const payment of payments) {
    const entry = totals.get(payment.currency) ?? { currency: payment.currency, totalMinor: 0, count: 0 };
    entry.totalMinor += payment.amountMinor;
    entry.count += 1;
    totals.set(payment.currency, entry);
  }
  return [...totals.values()].sort((a, b) => compareCurrencies(a.currency, b.currency));
}

export interface SubscriptionWithNextPayment {
  subscription: Subscription;
  nextPaymentDate: ISODate | null;
}

const STATUS_ORDER: Readonly<Record<SubscriptionStatus, number>> = { active: 0, paused: 1, cancelled: 2 };

/** Default list order: active first (soonest payment first), then paused, then cancelled; ties by name. */
export function withNextPaymentDates(
  subscriptions: readonly Subscription[],
  today: ISODate,
): SubscriptionWithNextPayment[] {
  return subscriptions
    .map((subscription) => ({ subscription, nextPaymentDate: nextPaymentDate(subscription, today) }))
    .sort((a, b) => {
      const byStatus = STATUS_ORDER[a.subscription.status] - STATUS_ORDER[b.subscription.status];
      if (byStatus !== 0) return byStatus;
      if (a.nextPaymentDate && b.nextPaymentDate) {
        const byDate = compareISODate(a.nextPaymentDate, b.nextPaymentDate);
        if (byDate !== 0) return byDate;
      }
      return a.subscription.name.localeCompare(b.subscription.name, undefined, { sensitivity: "base" });
    });
}
