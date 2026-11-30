import { describe, expect, it } from "vitest";
import {
  addDays,
  assertISODate,
  daysInMonth,
  differenceInDays,
  formatISODate,
  getLocalISODate,
  isLeapYear,
  parseISODate,
} from "@/lib/dates/iso-date";
import { nextOccurrenceOnOrAfter, nthOccurrence, occurrencesBetween, upcomingWindow } from "@/lib/dates/recurrence";

const d = assertISODate;

describe("ISO date helpers", () => {
  it("parses only real YYYY-MM-DD dates", () => {
    expect(parseISODate("2026-11-28")).toBe("2026-11-28");
    expect(parseISODate("2024-02-29")).toBe("2024-02-29");
    expect(parseISODate("2025-02-29")).toBeNull();
    expect(parseISODate("2025-04-31")).toBeNull();
    expect(parseISODate("2025-13-01")).toBeNull();
    expect(parseISODate("2025-1-5")).toBeNull();
    expect(parseISODate("2025-01-05T00:00:00Z")).toBeNull();
    expect(parseISODate("")).toBeNull();
  });

  it("knows leap years and month lengths", () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2025, 4)).toBe(30);
    expect(daysInMonth(2025, 12)).toBe(31);
  });

  it("adds days across month, year and leap-day boundaries", () => {
    expect(addDays(d("2026-11-28"), 29)).toBe("2026-12-27");
    expect(addDays(d("2026-12-31"), 1)).toBe("2027-01-01");
    expect(addDays(d("2024-02-28"), 1)).toBe("2024-02-29");
    expect(addDays(d("2025-02-28"), 1)).toBe("2025-03-01");
    expect(addDays(d("2026-03-01"), -1)).toBe("2026-02-28");
    // Across a DST change (Mar 8 2026 in North America) days still count as whole days.
    expect(addDays(d("2026-03-07"), 2)).toBe("2026-03-09");
    expect(differenceInDays(d("2026-12-25"), d("2026-11-28"))).toBe(27);
  });

  it("formats without shifting the calendar day", () => {
    expect(formatISODate(d("2026-01-01"), "en-US")).toBe("Jan 1, 2026");
    expect(formatISODate(d("2026-12-31"), "en-US")).toBe("Dec 31, 2026");
  });

  it("derives today's date from local clock fields, not UTC", () => {
    // 11:39 p.m. local time is still the 28th, even though it may be the 29th in UTC.
    expect(getLocalISODate(new Date(2026, 10, 28, 23, 39))).toBe("2026-11-28");
    expect(getLocalISODate(new Date(2026, 0, 1, 0, 0))).toBe("2026-01-01");
  });
});

describe("nthOccurrence", () => {
  it("steps weekly in 7-day increments", () => {
    expect(nthOccurrence(d("2026-01-06"), "weekly", 0)).toBe("2026-01-06");
    expect(nthOccurrence(d("2026-01-06"), "weekly", 1)).toBe("2026-01-13");
    expect(nthOccurrence(d("2026-12-29"), "weekly", 1)).toBe("2027-01-05");
  });

  it("clamps a 31st monthly anchor to short months and returns to the 31st (no drift)", () => {
    const anchor = d("2025-01-31");
    expect([0, 1, 2, 3, 4, 13].map((n) => nthOccurrence(anchor, "monthly", n))).toEqual([
      "2025-01-31",
      "2025-02-28",
      "2025-03-31",
      "2025-04-30",
      "2025-05-31",
      "2026-02-28",
    ]);
    expect(nthOccurrence(d("2024-01-31"), "monthly", 1)).toBe("2024-02-29");
  });

  it("rolls monthly occurrences into the next year", () => {
    expect(nthOccurrence(d("2025-11-15"), "monthly", 2)).toBe("2026-01-15");
    expect(nthOccurrence(d("2025-11-15"), "monthly", 26)).toBe("2028-01-15");
  });

  it("uses Feb 28 for a Feb 29 yearly anchor in non-leap years, Feb 29 in leap years", () => {
    const anchor = d("2024-02-29");
    expect(nthOccurrence(anchor, "yearly", 1)).toBe("2025-02-28");
    expect(nthOccurrence(anchor, "yearly", 3)).toBe("2027-02-28");
    expect(nthOccurrence(anchor, "yearly", 4)).toBe("2028-02-29");
  });

  it("rejects negative or fractional indexes", () => {
    expect(() => nthOccurrence(d("2025-01-01"), "monthly", -1)).toThrow(RangeError);
    expect(() => nthOccurrence(d("2025-01-01"), "monthly", 1.5)).toThrow(RangeError);
  });
});

describe("nextOccurrenceOnOrAfter", () => {
  it("returns today when today is a billing day", () => {
    expect(nextOccurrenceOnOrAfter(d("2025-03-14"), "monthly", d("2026-11-14"))).toBe("2026-11-14");
  });

  it("returns the next occurrence when the anchor is in the past", () => {
    expect(nextOccurrenceOnOrAfter(d("2025-03-14"), "monthly", d("2026-11-15"))).toBe("2026-12-14");
    expect(nextOccurrenceOnOrAfter(d("2026-01-06"), "weekly", d("2026-11-28"))).toBe("2026-12-01");
    expect(nextOccurrenceOnOrAfter(d("2025-12-05"), "yearly", d("2026-11-28"))).toBe("2026-12-05");
    expect(nextOccurrenceOnOrAfter(d("2025-12-05"), "yearly", d("2026-12-06"))).toBe("2027-12-05");
  });

  it("returns the anchor itself when the anchor is in the future", () => {
    expect(nextOccurrenceOnOrAfter(d("2027-03-01"), "monthly", d("2026-11-28"))).toBe("2027-03-01");
    expect(nextOccurrenceOnOrAfter(d("2027-03-01"), "weekly", d("2026-11-28"))).toBe("2027-03-01");
  });

  it("handles end-of-month anchors relative to today", () => {
    const anchor = d("2025-01-31");
    expect(nextOccurrenceOnOrAfter(anchor, "monthly", d("2026-02-01"))).toBe("2026-02-28");
    expect(nextOccurrenceOnOrAfter(anchor, "monthly", d("2026-03-01"))).toBe("2026-03-31");
    expect(nextOccurrenceOnOrAfter(anchor, "monthly", d("2026-11-28"))).toBe("2026-11-30");
  });

  it("handles a Feb 29 yearly anchor relative to today", () => {
    const anchor = d("2024-02-29");
    expect(nextOccurrenceOnOrAfter(anchor, "yearly", d("2026-11-28"))).toBe("2027-02-28");
    expect(nextOccurrenceOnOrAfter(anchor, "yearly", d("2027-03-01"))).toBe("2028-02-29");
  });

  it("works for anchors many years in the past", () => {
    expect(nextOccurrenceOnOrAfter(d("1990-06-15"), "weekly", d("2026-11-28"))).toBe("2026-12-04"); // 1990-06-15 was a Friday
    expect(nextOccurrenceOnOrAfter(d("1990-01-31"), "monthly", d("2026-11-28"))).toBe("2026-11-30");
  });
});

describe("upcomingWindow and occurrencesBetween", () => {
  it("defines the next 30 days as today through today + 29", () => {
    expect(upcomingWindow(d("2026-11-28"), 30)).toEqual({ start: "2026-11-28", end: "2026-12-27" });
    expect(upcomingWindow(d("2026-11-28"), 1)).toEqual({ start: "2026-11-28", end: "2026-11-28" });
    expect(() => upcomingWindow(d("2026-11-28"), 0)).toThrow(RangeError);
  });

  it("lists every weekly occurrence in the window", () => {
    const { start, end } = upcomingWindow(d("2026-11-28"), 30);
    expect(occurrencesBetween(d("2026-01-06"), "weekly", start, end)).toEqual([
      "2026-12-01",
      "2026-12-08",
      "2026-12-15",
      "2026-12-22",
    ]);
  });

  it("includes both ends of the window", () => {
    expect(occurrencesBetween(d("2026-01-06"), "weekly", d("2026-12-01"), d("2026-12-08"))).toEqual([
      "2026-12-01",
      "2026-12-08",
    ]);
  });

  it("returns nothing before the anchor or for an empty range", () => {
    expect(occurrencesBetween(d("2027-01-15"), "monthly", d("2026-11-28"), d("2026-12-27"))).toEqual([]);
    expect(occurrencesBetween(d("2026-01-06"), "weekly", d("2026-12-27"), d("2026-11-28"))).toEqual([]);
  });

  it("finds a monthly occurrence that falls inside the window", () => {
    expect(occurrencesBetween(d("2025-01-31"), "monthly", d("2026-11-28"), d("2026-12-31"))).toEqual([
      "2026-11-30",
      "2026-12-31",
    ]);
  });
});
