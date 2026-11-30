import type { BillingCycle } from "@/types/subscription";
import {
  addDays,
  daysInMonth,
  differenceInDays,
  getDateParts,
  toISODate,
  type ISODate,
} from "./iso-date";

/**
 * Recurrence rules
 * ----------------
 * Every occurrence is computed directly from the original billing anchor:
 * occurrence n = anchor + n cycles. We never compute "next = previous + 1 month",
 * because that drifts: Jan 31 → Feb 28 → Mar 28 → … would lose the 31st forever.
 *
 * - weekly:  anchor + 7n days
 * - monthly: same day-of-month as the anchor, clamped to the month's last day
 *            (anchor 31st → Feb 28/29, Apr 30, then back to Mar 31, May 31)
 * - yearly:  same month/day; a Feb 29 anchor falls on Feb 28 in non-leap years
 *
 * Occurrence 0 is the anchor itself, so nothing is scheduled before the anchor.
 */
export function nthOccurrence(anchor: ISODate, cycle: BillingCycle, n: number): ISODate {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`Occurrence index must be a non-negative integer, got ${n}`);
  }

  switch (cycle) {
    case "weekly":
      return addDays(anchor, 7 * n);
    case "monthly": {
      const { year, month, day } = getDateParts(anchor);
      const monthIndex = month - 1 + n; // months since January of the anchor year
      const targetYear = year + Math.floor(monthIndex / 12);
      const targetMonth = (monthIndex % 12) + 1;
      return toISODate({
        year: targetYear,
        month: targetMonth,
        day: Math.min(day, daysInMonth(targetYear, targetMonth)),
      });
    }
    case "yearly": {
      const { year, month, day } = getDateParts(anchor);
      const targetYear = year + n;
      return toISODate({ year: targetYear, month, day: Math.min(day, daysInMonth(targetYear, month)) });
    }
  }
}

/**
 * A cheap lower bound for the index of the first occurrence on or after `date`.
 * It may undershoot by one or two, which the caller corrects by stepping forward.
 */
function estimateIndex(anchor: ISODate, cycle: BillingCycle, date: ISODate): number {
  const days = differenceInDays(date, anchor);
  if (days <= 0) return 0;

  switch (cycle) {
    case "weekly":
      return Math.floor(days / 7);
    case "monthly": {
      const a = getDateParts(anchor);
      const d = getDateParts(date);
      return Math.max(0, (d.year - a.year) * 12 + (d.month - a.month) - 1);
    }
    case "yearly":
      return Math.max(0, getDateParts(date).year - getDateParts(anchor).year - 1);
  }
}

function firstIndexOnOrAfter(anchor: ISODate, cycle: BillingCycle, date: ISODate): number {
  let n = estimateIndex(anchor, cycle, date);
  while (nthOccurrence(anchor, cycle, n) < date) n += 1;
  return n;
}

/**
 * "Next payment" = the first scheduled occurrence on or after `today`.
 * If today is a billing day, today is returned. If the anchor is in the
 * future, the anchor is returned.
 *
 * `today` is always passed in explicitly so this is deterministic and testable.
 */
export function nextOccurrenceOnOrAfter(anchor: ISODate, cycle: BillingCycle, today: ISODate): ISODate {
  return nthOccurrence(anchor, cycle, firstIndexOnOrAfter(anchor, cycle, today));
}

/** Safety valve: a weekly bill over 10 years is ~520 occurrences. */
const MAX_OCCURRENCES = 1000;

/** Every scheduled occurrence between `start` and `end`, both inclusive, in date order. */
export function occurrencesBetween(
  anchor: ISODate,
  cycle: BillingCycle,
  start: ISODate,
  end: ISODate,
): ISODate[] {
  if (end < start) return [];

  const result: ISODate[] = [];
  let n = firstIndexOnOrAfter(anchor, cycle, start);
  let occurrence = nthOccurrence(anchor, cycle, n);

  while (occurrence <= end) {
    if (result.length >= MAX_OCCURRENCES) {
      throw new RangeError(`Date range produces more than ${MAX_OCCURRENCES} occurrences`);
    }
    result.push(occurrence);
    n += 1;
    occurrence = nthOccurrence(anchor, cycle, n);
  }
  return result;
}

export interface DateWindow {
  start: ISODate;
  end: ISODate;
}

/**
 * The "next N days" window, defined as today through today + (N − 1).
 * For N = 30 that is today plus the following 29 days: exactly 30 calendar days.
 */
export function upcomingWindow(today: ISODate, days: number): DateWindow {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError(`Window length must be a positive integer, got ${days}`);
  }
  return { start: today, end: addDays(today, days - 1) };
}
