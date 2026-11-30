"use client";

import { useToday } from "@/hooks/use-today";
import type { ISODate } from "@/lib/dates/iso-date";
import { upcomingWindow } from "@/lib/dates/recurrence";
import { categorySpendingByCurrency, estimateTotalsByCurrency, isActive } from "@/lib/subscriptions/estimates";
import {
  UPCOMING_WINDOW_DAYS,
  upcomingPayments,
  upcomingTotalsByCurrency,
  withNextPaymentDates,
} from "@/lib/subscriptions/schedule";
import type { Subscription } from "@/types/subscription";
import { SubscriptionList } from "@/components/subscriptions/subscription-list";
import { CategorySpendingChart } from "./category-spending-chart";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { SummaryCards } from "./summary-cards";
import { UpcomingPayments } from "./upcoming-payments";

/**
 * Client boundary for the dashboard. Everything date-dependent waits until
 * the browser reports its local "today" (see useToday), which avoids
 * server/client hydration mismatches.
 */
export function DashboardView({ subscriptions }: { subscriptions: readonly Subscription[] }) {
  const today = useToday();
  if (!today) return <DashboardSkeleton />;
  return <DashboardContent subscriptions={subscriptions} today={today} />;
}

/** Pure render of the dashboard for a given "today" — easy to test with a fixed date. */
export function DashboardContent({ subscriptions, today }: { subscriptions: readonly Subscription[]; today: ISODate }) {
  const dueWindow = upcomingWindow(today, UPCOMING_WINDOW_DAYS);
  const payments = upcomingPayments(subscriptions, today, UPCOMING_WINDOW_DAYS);
  const activeCount = subscriptions.filter(isActive).length;

  return (
    <div className="space-y-6">
      <SummaryCards
        estimates={estimateTotalsByCurrency(subscriptions)}
        upcomingTotals={upcomingTotalsByCurrency(payments)}
        upcomingCount={payments.length}
        activeCount={activeCount}
        inactiveCount={subscriptions.length - activeCount}
        dueWindow={dueWindow}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <UpcomingPayments className="lg:col-span-3" payments={payments} today={today} dueWindow={dueWindow} />
        <CategorySpendingChart className="lg:col-span-2" breakdown={categorySpendingByCurrency(subscriptions)} />
      </div>
      <SubscriptionList rows={withNextPaymentDates(subscriptions, today)} today={today} />
    </div>
  );
}
