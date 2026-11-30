/**
 * Supported currencies. Each one stores money as integer "minor units"
 * (cents/pence), and every currency supported so far uses 2 decimal places.
 * Adding a currency with different precision (e.g. JPY = 0) only requires
 * a new entry here — parsing and formatting read the digit count from this map.
 */
export const CURRENCIES = ["CAD", "USD", "EUR", "GBP"] as const;

export type Currency = (typeof CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = "CAD";

export const CURRENCY_MINOR_DIGITS: Readonly<Record<Currency, number>> = {
  CAD: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
};

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}

/** Sort helper that keeps currencies in the order declared above. */
export function compareCurrencies(a: Currency, b: Currency): number {
  return CURRENCIES.indexOf(a) - CURRENCIES.indexOf(b);
}
