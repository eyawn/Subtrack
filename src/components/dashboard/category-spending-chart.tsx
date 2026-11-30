"use client";

import { ChartPie } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/cn";
import { CURRENCY_MINOR_DIGITS, type Currency } from "@/lib/money/currency";
import { DEFAULT_LOCALE, formatMoney } from "@/lib/money/format";
import type { CurrencyCategoryBreakdown } from "@/lib/subscriptions/estimates";

function formatAxisTick(amountMinor: number, currency: Currency): string {
  return new Intl.NumberFormat(DEFAULT_LOCALE, { style: "currency", currency, maximumFractionDigits: 0 }).format(
    amountMinor / 10 ** CURRENCY_MINOR_DIGITS[currency],
  );
}

/**
 * Normalized monthly spending per category, one currency at a time.
 *
 * Accessibility: the SVG chart is decorative (aria-hidden). The same numbers
 * are always available as a sentence and a real <table> below it, which
 * screen readers and keyboard users can navigate normally.
 */
export function CategorySpendingChart({
  breakdown,
  className,
}: {
  breakdown: readonly CurrencyCategoryBreakdown[];
  className?: string;
}) {
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const current = breakdown.find((b) => b.currency === selectedCurrency) ?? breakdown[0];

  return (
    <Card aria-labelledby="category-title" className={cn("flex flex-col", className)}>
      <CardHeader
        titleId="category-title"
        title="Spending by category"
        description="Estimated per month, active subscriptions only"
        action={
          breakdown.length > 1 ? (
            <div role="group" aria-label="Chart currency" className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
              {breakdown.map(({ currency }) => {
                const pressed = currency === current?.currency;
                return (
                  <button
                    key={currency}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setSelectedCurrency(currency)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium motion-safe:transition-colors",
                      pressed
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                    )}
                  >
                    {currency}
                  </button>
                );
              })}
            </div>
          ) : null
        }
      />

      {!current ? (
        <EmptyState
          icon={ChartPie}
          title="No spending to chart yet"
          description="Category totals appear once you have at least one active subscription."
        />
      ) : (
        <ChartBody breakdown={current} reducedMotion={reducedMotion} />
      )}
    </Card>
  );
}

function ChartBody({ breakdown, reducedMotion }: { breakdown: CurrencyCategoryBreakdown; reducedMotion: boolean }) {
  const { currency, categories, totalMonthlyMinor } = breakdown;
  const data = categories.map((c) => ({ label: c.category, value: c.monthlyMinor }));
  const top = categories[0];
  const share = top && totalMonthlyMinor > 0 ? Math.round((top.monthlyMinor / totalMonthlyMinor) * 100) : 0;
  const allFree = totalMonthlyMinor === 0;

  return (
    <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {allFree || !top ? (
          <>All active {currency} subscriptions are currently free.</>
        ) : (
          <>
            <span className="font-medium text-slate-900 dark:text-white">{top.category}</span> is the largest share at{" "}
            {formatMoney(top.monthlyMinor, currency)} of {formatMoney(totalMonthlyMinor, currency)} {currency} per month ({share}%).
          </>
        )}
      </p>

      {allFree ? null : (
        <div aria-hidden="true" style={{ height: Math.max(140, data.length * 40) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }} accessibilityLayer={false}>
              <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
              <XAxis
                type="number"
                tickFormatter={(value: number) => formatAxisTick(value, currency)}
                tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={96}
                tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Bar dataKey="value" fill="var(--chart-bar)" radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={!reducedMotion} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <table className="w-full text-sm">
        <caption className="sr-only">Estimated monthly spending by category in {currency}</caption>
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            <th scope="col" className="py-2 font-medium">Category</th>
            <th scope="col" className="py-2 text-right font-medium">Subs</th>
            <th scope="col" className="py-2 text-right font-medium">Per month</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {categories.map((c) => (
            <tr key={c.category}>
              <th scope="row" className="py-2 text-left font-normal text-slate-700 dark:text-slate-200">{c.category}</th>
              <td className="py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">{c.activeCount}</td>
              <td className="py-2 text-right tabular-nums text-slate-900 dark:text-white">{formatMoney(c.monthlyMinor, currency)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-200 dark:border-slate-700">
            <th scope="row" className="py-2 text-left font-medium text-slate-900 dark:text-white">Total</th>
            <td className="py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">
              {categories.reduce((n, c) => n + c.activeCount, 0)}
            </td>
            <td className="py-2 text-right font-medium tabular-nums text-slate-900 dark:text-white">
              {formatMoney(totalMonthlyMinor, currency)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
