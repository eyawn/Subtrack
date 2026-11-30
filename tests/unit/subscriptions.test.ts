import { describe, expect, it } from "vitest";
import { assertISODate } from "@/lib/dates/iso-date";
import { DEMO_SUBSCRIPTIONS } from "@/lib/demo/sample-data";
import {
  categorySpendingByCurrency,
  estimateTotalsByCurrency,
  monthlyEstimateMinor,
  yearlyEstimateMinor,
} from "@/lib/subscriptions/estimates";
import {
  nextPaymentDate,
  upcomingPayments,
  upcomingTotalsByCurrency,
  withNextPaymentDates,
} from "@/lib/subscriptions/schedule";
import type { Subscription } from "@/types/subscription";

const today = assertISODate("2026-11-28");

function make(overrides: Partial<Subscription> & Pick<Subscription, "id">): Subscription {
  return {
    name: overrides.id,
    amountMinor: 1000,
    currency: "CAD",
    billingCycle: "monthly",
    category: "Other",
    billingAnchorDate: assertISODate("2026-01-10"),
    status: "active",
    websiteUrl: null,
    notes: null,
    reminderDaysBefore: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("normalized estimates", () => {
  it("normalizes each billing cycle", () => {
    expect(yearlyEstimateMinor({ amountMinor: 1000, billingCycle: "weekly" })).toBe(52000);
    expect(monthlyEstimateMinor({ amountMinor: 1000, billingCycle: "weekly" })).toBeCloseTo(4333.333, 3);
    expect(yearlyEstimateMinor({ amountMinor: 1699, billingCycle: "monthly" })).toBe(20388);
    expect(monthlyEstimateMinor({ amountMinor: 1699, billingCycle: "monthly" })).toBe(1699);
    expect(yearlyEstimateMinor({ amountMinor: 11900, billingCycle: "yearly" })).toBe(11900);
    expect(monthlyEstimateMinor({ amountMinor: 11900, billingCycle: "yearly" })).toBeCloseTo(991.667, 3);
  });

  it("excludes paused and cancelled subscriptions from totals", () => {
    const totals = estimateTotalsByCurrency([
      make({ id: "a", amountMinor: 1000 }),
      make({ id: "b", amountMinor: 5000, status: "paused" }),
      make({ id: "c", amountMinor: 7000, status: "cancelled" }),
    ]);
    expect(totals).toEqual([{ currency: "CAD", yearlyMinor: 12000, monthlyMinor: 1000, activeCount: 1 }]);
  });

  it("keeps a separate total for each currency", () => {
    const totals = estimateTotalsByCurrency([
      make({ id: "usd", currency: "USD", amountMinor: 500 }),
      make({ id: "cad1", amountMinor: 1000 }),
      make({ id: "cad2", amountMinor: 250 }),
      make({ id: "gbp", currency: "GBP", amountMinor: 1200, billingCycle: "yearly" }),
    ]);
    expect(totals.map((t) => [t.currency, t.monthlyMinor, t.activeCount])).toEqual([
      ["CAD", 1250, 2],
      ["USD", 500, 1],
      ["GBP", 100, 1],
    ]);
  });

  it("does not round intermediate values before totalling", () => {
    // Three yearly $1.00 plans: each is 8.33… cents/month. Rounding each first gives 24; the true total is 25.
    const totals = estimateTotalsByCurrency(
      ["x", "y", "z"].map((id) => make({ id, amountMinor: 100, billingCycle: "yearly" })),
    );
    expect(totals[0]?.monthlyMinor).toBe(25);
  });

  it("returns no totals when nothing is active", () => {
    expect(estimateTotalsByCurrency([make({ id: "p", status: "paused" })])).toEqual([]);
  });

  it("breaks spending down by category within each currency, largest first", () => {
    const breakdown = categorySpendingByCurrency([
      make({ id: "s1", category: "Software", amountMinor: 500 }),
      make({ id: "e1", category: "Entertainment", amountMinor: 1500 }),
      make({ id: "s2", category: "Software", amountMinor: 700 }),
      make({ id: "e2", category: "Entertainment", amountMinor: 9999, status: "cancelled" }),
      make({ id: "u1", category: "Utilities", amountMinor: 300, currency: "USD" }),
    ]);
    expect(breakdown).toEqual([
      {
        currency: "CAD",
        totalMonthlyMinor: 2700,
        categories: [
          { category: "Entertainment", monthlyMinor: 1500, activeCount: 1 },
          { category: "Software", monthlyMinor: 1200, activeCount: 2 },
        ],
      },
      {
        currency: "USD",
        totalMonthlyMinor: 300,
        categories: [{ category: "Utilities", monthlyMinor: 300, activeCount: 1 }],
      },
    ]);
  });
});

describe("schedule", () => {
  it("returns no next payment for inactive subscriptions", () => {
    expect(nextPaymentDate(make({ id: "p", status: "paused" }), today)).toBeNull();
    expect(nextPaymentDate(make({ id: "a" }), today)).toBe("2026-12-10");
  });

  it("lists every occurrence in the 30-day window, sorted by date, excluding inactive", () => {
    const payments = upcomingPayments(
      [
        make({ id: "weekly", name: "Gym", billingCycle: "weekly", billingAnchorDate: assertISODate("2026-01-06") }),
        make({ id: "monthly", name: "Phone", billingAnchorDate: assertISODate("2025-06-10") }),
        make({ id: "paused", name: "Paused", status: "paused", billingAnchorDate: assertISODate("2025-06-01") }),
        make({ id: "far", name: "Annual", billingCycle: "yearly", billingAnchorDate: assertISODate("2025-06-01") }),
      ],
      today,
    );
    expect(payments.map((p) => `${p.date} ${p.name}`)).toEqual([
      "2026-12-01 Gym",
      "2026-12-08 Gym",
      "2026-12-10 Phone",
      "2026-12-15 Gym",
      "2026-12-22 Gym",
    ]);
    expect(new Set(payments.map((p) => p.key)).size).toBe(payments.length);
  });

  it("totals upcoming scheduled amounts per currency", () => {
    const payments = upcomingPayments(
      [
        make({ id: "w", billingCycle: "weekly", amountMinor: 1200, billingAnchorDate: assertISODate("2026-01-06") }),
        make({ id: "u", currency: "USD", amountMinor: 11900, billingCycle: "yearly", billingAnchorDate: assertISODate("2025-12-05") }),
      ],
      today,
    );
    expect(upcomingTotalsByCurrency(payments)).toEqual([
      { currency: "CAD", totalMinor: 4800, count: 4 },
      { currency: "USD", totalMinor: 11900, count: 1 },
    ]);
  });

  it("orders the list: active by next payment, then paused, then cancelled", () => {
    const ordered = withNextPaymentDates(
      [
        make({ id: "cancelled", status: "cancelled" }),
        make({ id: "later", billingAnchorDate: assertISODate("2026-01-20") }),
        make({ id: "paused", status: "paused" }),
        make({ id: "sooner", billingAnchorDate: assertISODate("2026-01-01") }),
      ],
      today,
    );
    expect(ordered.map((row) => [row.subscription.id, row.nextPaymentDate])).toEqual([
      ["sooner", "2026-12-01"],
      ["later", "2026-12-20"],
      ["paused", null],
      ["cancelled", null],
    ]);
  });
});

describe("demo data", () => {
  it("uses unique demo-prefixed ids and valid integer amounts", () => {
    const ids = DEMO_SUBSCRIPTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of DEMO_SUBSCRIPTIONS) {
      expect(s.id.startsWith("demo-")).toBe(true);
      expect(Number.isSafeInteger(s.amountMinor) && s.amountMinor >= 0).toBe(true);
    }
  });

  it("covers the required sample scenarios", () => {
    const has = (predicate: (s: Subscription) => boolean) => DEMO_SUBSCRIPTIONS.some(predicate);
    expect(has((s) => s.billingCycle === "weekly")).toBe(true);
    expect(has((s) => s.billingCycle === "yearly" && s.category === "Software")).toBe(true);
    expect(has((s) => s.category === "Utilities")).toBe(true);
    expect(has((s) => s.amountMinor === 0)).toBe(true);
    expect(has((s) => s.status === "paused")).toBe(true);
  });
});
