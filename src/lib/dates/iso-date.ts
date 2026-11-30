/**
 * Date-only values ("2026-03-14") with no time and no time zone.
 *
 * Why not `new Date("2026-03-14")`? JavaScript parses that string as UTC
 * midnight, so in Toronto it displays as March 13 at 7 p.m. Billing dates
 * are calendar days, so we keep them as validated strings and do arithmetic
 * on "epoch days" (whole days since 1970-01-01) computed in UTC, where no
 * daylight-saving shifts exist.
 */
export type ISODate = string & { readonly __brand: "ISODate" };

export interface DateParts {
  year: number;
  /** 1–12 (not JavaScript's 0–11). */
  month: number;
  day: number;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const MIN_YEAR = 1900;
const MAX_YEAR = 9999;

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  const days = DAYS_IN_MONTH[month - 1];
  if (days === undefined) throw new RangeError(`Invalid month: ${month}`);
  return days;
}

export function isValidDateParts({ year, month, day }: DateParts): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= MIN_YEAR &&
    year <= MAX_YEAR &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

export function toISODate(parts: DateParts): ISODate {
  if (!isValidDateParts(parts)) {
    throw new RangeError(`Invalid date: ${JSON.stringify(parts)}`);
  }
  const y = String(parts.year).padStart(4, "0");
  const m = String(parts.month).padStart(2, "0");
  const d = String(parts.day).padStart(2, "0");
  return `${y}-${m}-${d}` as ISODate;
}

/** Strictly parses "YYYY-MM-DD". Returns null for anything else, including impossible dates like 2025-02-30. */
export function parseISODate(value: string): ISODate | null {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return null;
  const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return isValidDateParts(parts) ? (value as ISODate) : null;
}

export function assertISODate(value: string): ISODate {
  const parsed = parseISODate(value);
  if (!parsed) throw new RangeError(`Expected a YYYY-MM-DD date, got "${value}"`);
  return parsed;
}

export function getDateParts(date: ISODate): DateParts {
  const [year, month, day] = date.split("-").map(Number);
  return { year: year ?? NaN, month: month ?? NaN, day: day ?? NaN };
}

export function toEpochDay(date: ISODate): number {
  const { year, month, day } = getDateParts(date);
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

export function fromEpochDay(epochDay: number): ISODate {
  const d = new Date(epochDay * MS_PER_DAY);
  return toISODate({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
}

export function addDays(date: ISODate, days: number): ISODate {
  return fromEpochDay(toEpochDay(date) + days);
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function differenceInDays(to: ISODate, from: ISODate): number {
  return toEpochDay(to) - toEpochDay(from);
}

/** Zero-padded YYYY-MM-DD strings sort correctly as plain strings. */
export function compareISODate(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Today's calendar date as seen by the given clock in the *runtime's* local
 * time zone (the browser's, when called client-side).
 */
export function getLocalISODate(now: Date = new Date()): ISODate {
  return toISODate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}

/**
 * Formats a date-only value for display. Formatting a UTC-midnight instant
 * *in UTC* guarantees the printed day matches the stored day.
 */
export function formatISODate(
  date: ISODate,
  locale: string = "en-CA",
  options: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "numeric" },
): string {
  const { year, month, day } = getDateParts(date);
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}
