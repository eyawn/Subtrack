import { ListPlus, Pencil } from "lucide-react";
import { ghostButton } from "@/components/ui/button-styles";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatISODate, type ISODate } from "@/lib/dates/iso-date";
import { relativeDayLabel } from "@/lib/dates/relative";
import { formatMoney } from "@/lib/money/format";
import { monthlyEstimateMinor } from "@/lib/subscriptions/estimates";
import type { SubscriptionWithNextPayment } from "@/lib/subscriptions/schedule";
import type { BillingCycle, Subscription } from "@/types/subscription";
import { StatusBadge } from "./status-badge";

const CYCLE_SUFFIX: Readonly<Record<BillingCycle, string>> = {
  weekly: "/ week",
  monthly: "/ month",
  yearly: "/ year",
};

function Amount({ subscription }: { subscription: Subscription }) {
  return (
    <>
      <span className="font-medium tabular-nums text-slate-900 dark:text-white">
        {formatMoney(subscription.amountMinor, subscription.currency)}
      </span>{" "}
      <span className="text-xs text-slate-500 dark:text-slate-400">
        {subscription.currency} {CYCLE_SUFFIX[subscription.billingCycle]}
      </span>
    </>
  );
}

function NextPayment({ date, today }: { date: ISODate | null; today: ISODate }) {
  if (!date) {
    return <span className="text-slate-400 dark:text-slate-500">Not scheduled</span>;
  }
  return (
    <span className="whitespace-nowrap">
      <span className="text-slate-900 dark:text-white">{formatISODate(date)}</span>
      <span className="block text-xs text-slate-500 dark:text-slate-400">{relativeDayLabel(date, today)}</span>
    </span>
  );
}

function EditButton({ subscription, onEdit }: { subscription: Subscription; onEdit: (s: Subscription) => void }) {
  return (
    <button
      type="button"
      onClick={() => onEdit(subscription)}
      aria-label={`Edit ${subscription.name}`}
      className={`${ghostButton} px-2 py-1.5`}
    >
      <Pencil className="size-4" aria-hidden="true" />
      <span className="md:sr-only">Edit</span>
    </button>
  );
}

/** Desktop: table. Mobile: stacked cards (no sideways scrolling). */
export function SubscriptionList({
  rows,
  today,
  onEdit,
}: {
  rows: readonly SubscriptionWithNextPayment[];
  today: ISODate;
  onEdit: (subscription: Subscription) => void;
}) {
  return (
    <Card aria-labelledby="subscriptions-title">
      <CardHeader
        titleId="subscriptions-title"
        title="Subscriptions"
        description={`${rows.length} tracked · active first, soonest payment first`}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={ListPlus}
          title="No subscriptions yet"
          description="Use “Add subscription” to track your first recurring payment. It will show up here with its next payment date."
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <caption className="sr-only">All tracked subscriptions</caption>
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-left text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th scope="col" className="px-5 py-2.5 font-medium">Name</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Amount</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Est. per month</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Next payment</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map(({ subscription: s, nextPaymentDate }) => (
                  <tr key={s.id} className={s.status === "active" ? undefined : "text-slate-500 dark:text-slate-400"}>
                    <th scope="row" className="max-w-72 px-5 py-3 text-left font-normal">
                      <span className="block truncate font-medium text-slate-900 dark:text-white" title={s.name}>
                        {s.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{s.category}</span>
                    </th>
                    <td className="whitespace-nowrap px-3 py-3">
                      <Amount subscription={s} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {s.status === "active" ? (
                        formatMoney(monthlyEstimateMinor(s), s.currency)
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">Not counted</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <NextPayment date={nextPaymentDate} today={today} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <EditButton subscription={s} onEdit={onEdit} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100 md:hidden dark:divide-slate-800 dark:border-slate-800">
            {rows.map(({ subscription: s, nextPaymentDate }) => (
              <li key={s.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-slate-900 dark:text-white">{s.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{s.category}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Amount</dt>
                    <dd>
                      <Amount subscription={s} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Next payment</dt>
                    <dd>
                      <NextPayment date={nextPaymentDate} today={today} />
                    </dd>
                  </div>
                </dl>
                <div className="mt-3 flex justify-end">
                  <EditButton subscription={s} onEdit={onEdit} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <strong className="font-medium text-slate-600 dark:text-slate-300">Paused</strong> and{" "}
        <strong className="font-medium text-slate-600 dark:text-slate-300">cancelled</strong> only change what SubTrack
        tracks. They don&apos;t pause billing or cancel the actual service — do that with the provider.
      </p>
    </Card>
  );
}
