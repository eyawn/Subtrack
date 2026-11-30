import { CalendarCheck } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { formatISODate, getDateParts, type ISODate } from "@/lib/dates/iso-date";
import type { DateWindow } from "@/lib/dates/recurrence";
import { relativeDayLabel } from "@/lib/dates/relative";
import { formatMoney } from "@/lib/money/format";
import type { UpcomingPayment } from "@/lib/subscriptions/schedule";

const VISIBLE_COUNT = 6;

function PaymentRow({ payment, today }: { payment: UpcomingPayment; today: ISODate }) {
  const isToday = payment.date === today;
  const month = formatISODate(payment.date, undefined, { month: "short" });
  const fullDate = formatISODate(payment.date, undefined, { weekday: "short", month: "short", day: "numeric" });

  return (
    <li className="flex items-center gap-3 py-3">
      {/* Decorative calendar tile; the full date is in the text beside it. */}
      <div
        aria-hidden="true"
        className={cn(
          "flex size-11 shrink-0 flex-col items-center justify-center rounded-lg border text-center leading-none",
          isToday
            ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-200"
            : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
        )}
      >
        <span className="text-[10px] font-medium uppercase tracking-wide">{month}</span>
        <span className="text-base font-semibold">{getDateParts(payment.date).day}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-900 dark:text-white" title={payment.name}>
          {payment.name}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {relativeDayLabel(payment.date, today)} · {fullDate}
        </p>
      </div>
      <p className="shrink-0 text-right font-medium tabular-nums text-slate-900 dark:text-white">
        {formatMoney(payment.amountMinor, payment.currency)}
        <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">{payment.currency}</span>
      </p>
    </li>
  );
}

export function UpcomingPayments({
  payments,
  today,
  dueWindow,
  className,
}: {
  payments: readonly UpcomingPayment[];
  today: ISODate;
  dueWindow: DateWindow;
  className?: string;
}) {
  const visible = payments.slice(0, VISIBLE_COUNT);
  const hidden = payments.slice(VISIBLE_COUNT);
  const range = `${formatISODate(dueWindow.start)} – ${formatISODate(dueWindow.end)}`;

  return (
    <Card aria-labelledby="upcoming-title" className={cn("flex flex-col", className)}>
      <CardHeader titleId="upcoming-title" title="Upcoming payments" description={`Next 30 days · ${range}`} />

      {payments.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="Nothing due in the next 30 days"
          description="Active subscriptions with a payment in this window will appear here."
        />
      ) : (
        <div className="px-5">
          <ol className="divide-y divide-slate-100 dark:divide-slate-800">
            {visible.map((payment) => (
              <PaymentRow key={payment.key} payment={payment} today={today} />
            ))}
          </ol>
          {hidden.length > 0 ? (
            <details className="group border-t border-slate-100 dark:border-slate-800">
              <summary className="rounded-md py-3 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">
                <span className="group-open:hidden">Show {hidden.length} more</span>
                <span className="hidden group-open:inline">Show fewer</span>
              </summary>
              <ol className="divide-y divide-slate-100 dark:divide-slate-800">
                {hidden.map((payment) => (
                  <PaymentRow key={payment.key} payment={payment} today={today} />
                ))}
              </ol>
            </details>
          ) : null}
        </div>
      )}

      <p className="mt-auto px-5 pb-5 pt-2 text-xs text-slate-500 dark:text-slate-400">
        Scheduled dates only. SubTrack doesn&apos;t know whether a charge actually went through.
      </p>
    </Card>
  );
}
