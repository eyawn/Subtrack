import { cn } from "@/lib/cn";
import type { Currency } from "@/lib/money/currency";
import { formatMoney } from "@/lib/money/format";

export interface CurrencyAmount {
  currency: Currency;
  amountMinor: number;
}

/**
 * Shows one line per currency. Amounts in different currencies are never
 * combined, so a user with CAD and USD bills sees two figures.
 */
export function CurrencyAmounts({ amounts, emptyLabel }: { amounts: readonly CurrencyAmount[]; emptyLabel: string }) {
  if (amounts.length === 0) {
    return (
      <p className="text-2xl font-semibold text-slate-400 dark:text-slate-500">
        <span aria-hidden="true">—</span>
        <span className="sr-only">{emptyLabel}</span>
      </p>
    );
  }

  return (
    <ul className="space-y-0.5">
      {amounts.map(({ currency, amountMinor }, index) => (
        <li key={currency} className="flex items-baseline gap-1.5">
          <span
            className={cn(
              "font-semibold tabular-nums text-slate-900 dark:text-white",
              index === 0 ? "text-2xl" : "text-base",
            )}
          >
            {formatMoney(amountMinor, currency)}
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{currency}</span>
        </li>
      ))}
    </ul>
  );
}
