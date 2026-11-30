import { CalendarClock, CalendarRange, ListChecks, Wallet, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { formatISODate } from "@/lib/dates/iso-date";
import type { DateWindow } from "@/lib/dates/recurrence";
import type { CurrencyEstimate } from "@/lib/subscriptions/estimates";
import type { UpcomingTotal } from "@/lib/subscriptions/schedule";
import { CurrencyAmounts } from "./currency-amounts";

function StatCard({ title, icon: Icon, children, footnote }: { title: string; icon: LucideIcon; children: ReactNode; footnote: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-slate-600 dark:text-slate-300">{title}</h2>
        <Icon className="size-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
      </div>
      <div className="min-h-8">{children}</div>
      <p className="mt-auto text-xs text-slate-500 dark:text-slate-400">{footnote}</p>
    </div>
  );
}

interface SummaryCardsProps {
  estimates: readonly CurrencyEstimate[];
  upcomingTotals: readonly UpcomingTotal[];
  upcomingCount: number;
  activeCount: number;
  inactiveCount: number;
  dueWindow: DateWindow;
}

export function SummaryCards({ estimates, upcomingTotals, upcomingCount, activeCount, inactiveCount, dueWindow }: SummaryCardsProps) {
  const short = { month: "short", day: "numeric" } as const;

  return (
    <section aria-label="Summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Est. monthly cost" icon={Wallet} footnote="Normalized average — not what any single month will charge.">
        <CurrencyAmounts
          amounts={estimates.map((e) => ({ currency: e.currency, amountMinor: e.monthlyMinor }))}
          emptyLabel="No active subscriptions"
        />
      </StatCard>

      <StatCard title="Est. yearly cost" icon={CalendarRange} footnote="Weekly × 52, monthly × 12, yearly × 1.">
        <CurrencyAmounts
          amounts={estimates.map((e) => ({ currency: e.currency, amountMinor: e.yearlyMinor }))}
          emptyLabel="No active subscriptions"
        />
      </StatCard>

      <StatCard
        title="Active subscriptions"
        icon={ListChecks}
        footnote={
          activeCount + inactiveCount === 0
            ? "Nothing tracked yet."
            : inactiveCount === 0
              ? "All tracked subscriptions are active."
              : `${inactiveCount} paused or cancelled (not counted).`
        }
      >
        <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{activeCount}</p>
      </StatCard>

      <StatCard
        title="Due in next 30 days"
        icon={CalendarClock}
        footnote={
          <>
            {upcomingCount} scheduled {upcomingCount === 1 ? "payment" : "payments"}, {formatISODate(dueWindow.start, undefined, short)}–
            {formatISODate(dueWindow.end, undefined, short)}.
          </>
        }
      >
        <CurrencyAmounts
          amounts={upcomingTotals.map((t) => ({ currency: t.currency, amountMinor: t.totalMinor }))}
          emptyLabel="Nothing scheduled"
        />
      </StatCard>
    </section>
  );
}
