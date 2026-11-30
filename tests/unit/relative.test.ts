import { describe, expect, it } from "vitest";
import { assertISODate } from "@/lib/dates/iso-date";
import { relativeDayLabel } from "@/lib/dates/relative";

const today = assertISODate("2026-11-28");

describe("relativeDayLabel", () => {
  it.each<[string, string]>([
    ["2026-11-28", "Today"],
    ["2026-11-29", "Tomorrow"],
    ["2026-11-27", "Yesterday"],
    ["2026-12-05", "In 7 days"],
    ["2026-11-25", "3 days ago"],
    ["2027-01-02", "In 35 days"],
  ])("labels %s as %j", (date, expected) => {
    expect(relativeDayLabel(assertISODate(date), today)).toBe(expected);
  });
});
