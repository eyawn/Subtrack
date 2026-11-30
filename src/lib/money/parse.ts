import { CURRENCY_MINOR_DIGITS, type Currency } from "./currency";

/** Largest amount a single subscription may have: 1,000,000.00 in a 2-digit currency. */
export const MAX_AMOUNT_MINOR = 100_000_000;

export type MoneyParseError = "empty" | "invalid_format" | "too_many_decimals" | "too_large";

export type MoneyParseResult =
  | { ok: true; amountMinor: number }
  | { ok: false; error: MoneyParseError; message: string };

// Optional whole part, optional fraction, nothing else: "12", "12.5", "12.50", ".5".
// No signs, no exponents, no thousands separators.
const AMOUNT_PATTERN = /^(\d+)?(?:\.(\d+))?$/;

/**
 * Turns user input like "12.99" into integer minor units (1299) without ever
 * going through a floating-point number. Input with more decimals than the
 * currency supports is rejected rather than silently rounded.
 */
export function parseMoneyInput(input: string, currency: Currency): MoneyParseResult {
  const trimmed = input.trim();
  if (trimmed === "") {
    return failure("empty", "Enter an amount.");
  }

  const match = AMOUNT_PATTERN.exec(trimmed);
  const wholePart = match?.[1] ?? "";
  const fractionPart = match?.[2] ?? "";
  if (!match || (wholePart === "" && fractionPart === "")) {
    return failure(
      "invalid_format",
      "Use digits with an optional decimal point, for example 12.99 (no commas or currency symbols).",
    );
  }

  const digits = CURRENCY_MINOR_DIGITS[currency];
  if (fractionPart.length > digits) {
    return failure(
      "too_many_decimals",
      digits === 0
        ? `${currency} amounts can't have decimals.`
        : `${currency} amounts can have at most ${digits} decimal places.`,
    );
  }

  // Strip leading zeros, then bail out early on absurdly long input so the
  // Number() conversion below always works with safe integers.
  const whole = wholePart.replace(/^0+(?=\d)/, "") || "0";
  if (whole.length > 12) {
    return tooLarge(currency);
  }

  const amountMinor = Number(whole) * 10 ** digits + Number(fractionPart.padEnd(digits, "0") || "0");
  if (amountMinor > MAX_AMOUNT_MINOR) {
    return tooLarge(currency);
  }

  return { ok: true, amountMinor };
}

function tooLarge(currency: Currency): MoneyParseResult {
  const limit = MAX_AMOUNT_MINOR / 10 ** CURRENCY_MINOR_DIGITS[currency];
  return failure("too_large", `Amounts can't exceed ${limit.toLocaleString("en-CA")} ${currency}.`);
}

function failure(error: MoneyParseError, message: string): MoneyParseResult {
  return { ok: false, error, message };
}
