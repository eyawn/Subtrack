import { CURRENCY_MINOR_DIGITS, type Currency } from "./currency";

export const DEFAULT_LOCALE = "en-CA";

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(locale: string, currency: Currency): Intl.NumberFormat {
  const key = `${locale}|${currency}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

/**
 * Formats an amount in minor units for display.
 *
 * `amountMinor` may be fractional (e.g. a weekly bill's monthly estimate is
 * amount × 52 ÷ 12). This is the "final display boundary": we round to whole
 * minor units here and nowhere earlier.
 */
export function formatMoney(amountMinor: number, currency: Currency, locale: string = DEFAULT_LOCALE): string {
  const digits = CURRENCY_MINOR_DIGITS[currency];
  const roundedMinor = Math.round(amountMinor);
  return getFormatter(locale, currency).format(roundedMinor / 10 ** digits);
}

/**
 * Integer minor units → plain decimal string for form inputs ("1299" → "12.99").
 * Uses string math so no floating-point artefacts appear.
 */
export function minorToDecimalString(amountMinor: number, currency: Currency): string {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) {
    throw new RangeError(`Expected a non-negative integer amount, got ${amountMinor}`);
  }
  const digits = CURRENCY_MINOR_DIGITS[currency];
  if (digits === 0) return String(amountMinor);
  const padded = String(amountMinor).padStart(digits + 1, "0");
  return `${padded.slice(0, -digits)}.${padded.slice(-digits)}`;
}
