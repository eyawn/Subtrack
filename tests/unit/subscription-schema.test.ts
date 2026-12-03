import { describe, expect, it } from "vitest";
import { assertISODate } from "@/lib/dates/iso-date";
import { DEMO_SUBSCRIPTIONS } from "@/lib/demo/sample-data";
import {
  emptyFormValues,
  isHttpUrl,
  storedSubscriptionSchema,
  subscriptionFormSchema,
  toFormValues,
  type SubscriptionFormValues,
} from "@/lib/validation/subscription-schema";

const validForm: SubscriptionFormValues = {
  name: "  StreamBox Premium  ",
  amount: "16.99",
  currency: "CAD",
  billingCycle: "monthly",
  category: "Entertainment",
  billingAnchorDate: "2026-03-14",
  status: "active",
  websiteUrl: "https://example.com/account",
  notes: "  Family plan  ",
  reminderDaysBefore: "3",
};

/** Returns { fieldName: firstMessage } for a failed parse, or null if it passed. */
function fieldErrors(values: Partial<SubscriptionFormValues>): Record<string, string> | null {
  const result = subscriptionFormSchema.safeParse({ ...validForm, ...values });
  if (result.success) return null;
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".");
    errors[key] ??= issue.message;
  }
  return errors;
}

describe("subscriptionFormSchema", () => {
  it("converts valid form strings into a clean SubscriptionInput", () => {
    const result = subscriptionFormSchema.safeParse(validForm);
    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      name: "StreamBox Premium",
      amountMinor: 1699,
      currency: "CAD",
      billingCycle: "monthly",
      category: "Entertainment",
      billingAnchorDate: "2026-03-14",
      status: "active",
      websiteUrl: "https://example.com/account",
      notes: "Family plan",
      reminderDaysBefore: 3,
    });
  });

  it("turns blank optional fields into null", () => {
    const result = subscriptionFormSchema.safeParse({ ...validForm, websiteUrl: "  ", notes: "", reminderDaysBefore: "" });
    expect(result.data).toMatchObject({ websiteUrl: null, notes: null, reminderDaysBefore: null });
  });

  it("accepts a zero amount (free plans)", () => {
    expect(subscriptionFormSchema.safeParse({ ...validForm, amount: "0" }).data?.amountMinor).toBe(0);
  });

  it("requires a name of 1–100 characters", () => {
    expect(fieldErrors({ name: "   " })).toEqual({ name: "Enter a name." });
    expect(fieldErrors({ name: "x".repeat(100) })).toBeNull();
    expect(fieldErrors({ name: "x".repeat(101) })).toEqual({ name: "Keep the name to 100 characters or fewer." });
  });

  it("rejects bad amounts with the money parser's message", () => {
    expect(fieldErrors({ amount: "" })).toEqual({ amount: "Enter an amount." });
    expect(fieldErrors({ amount: "-5" })?.amount).toContain("Use digits");
    expect(fieldErrors({ amount: "9.999", currency: "USD" })).toEqual({
      amount: "USD amounts can have at most 2 decimal places.",
    });
  });

  it("reports several field errors at once", () => {
    expect(fieldErrors({ name: "", amount: "abc", reminderDaysBefore: "x" })).toMatchObject({
      name: "Enter a name.",
      amount: expect.stringContaining("Use digits"),
      reminderDaysBefore: expect.stringContaining("whole number"),
    });
  });

  it("rejects unsupported enum values", () => {
    expect(fieldErrors({ currency: "JPY" as never })).toEqual({ currency: "Choose a currency." });
    expect(fieldErrors({ billingCycle: "daily" as never })).toEqual({ billingCycle: "Choose a billing cycle." });
    expect(fieldErrors({ status: "deleted" as never })).toEqual({ status: "Choose a status." });
  });

  it.each(["", "2025-02-30", "2025-2-3", "03/14/2026", "2026-03-14T00:00:00Z"])("rejects date %j", (date) => {
    expect(fieldErrors({ billingAnchorDate: date })).toEqual({ billingAnchorDate: "Enter a valid date." });
  });

  it.each(["javascript:alert(1)", "ftp://example.com", "example.com", "data:text/html,hi"])("rejects URL %j", (url) => {
    expect(fieldErrors({ websiteUrl: url })?.websiteUrl).toContain("http://");
  });

  it("limits notes to 1,000 characters", () => {
    expect(fieldErrors({ notes: "n".repeat(1000) })).toBeNull();
    expect(Object.keys(fieldErrors({ notes: "n".repeat(1001) }) ?? {})).toEqual(["notes"]);
  });

  it.each<[string, number | null]>([["0", 0], ["7", 7], ["365", 365], ["", null]])("accepts reminder %j", (value, expected) => {
    expect(subscriptionFormSchema.safeParse({ ...validForm, reminderDaysBefore: value }).data?.reminderDaysBefore).toBe(expected);
  });

  it.each(["-1", "1.5", "366", "abc", "1e2"])("rejects reminder %j", (value) => {
    expect(Object.keys(fieldErrors({ reminderDaysBefore: value }) ?? {})).toEqual(["reminderDaysBefore"]);
  });
});

describe("form value helpers", () => {
  it("starts a new form with sensible defaults", () => {
    expect(emptyFormValues(assertISODate("2026-12-03"))).toMatchObject({
      currency: "CAD",
      billingCycle: "monthly",
      status: "active",
      billingAnchorDate: "2026-12-03",
    });
  });

  it("round-trips every demo subscription through the edit form", () => {
    for (const subscription of DEMO_SUBSCRIPTIONS) {
      const result = subscriptionFormSchema.safeParse(toFormValues(subscription));
      expect(result.success).toBe(true);
      // Overlaying the parsed fields must leave the original unchanged.
      expect({ ...subscription, ...result.data }).toEqual(subscription);
    }
  });

  it("only treats http(s) as web links", () => {
    expect(isHttpUrl("https://example.com")).toBe(true);
    expect(isHttpUrl("http://localhost:3000/x")).toBe(true);
    expect(isHttpUrl("mailto:me@example.com")).toBe(false);
    expect(isHttpUrl("not a url")).toBe(false);
  });
});

describe("storedSubscriptionSchema", () => {
  it("accepts every demo subscription", () => {
    for (const subscription of DEMO_SUBSCRIPTIONS) {
      expect(storedSubscriptionSchema.safeParse(subscription).success).toBe(true);
    }
  });

  it.each<[string, Record<string, unknown>]>([
    ["fractional cents", { amountMinor: 12.5 }],
    ["negative amount", { amountMinor: -1 }],
    ["amount as string", { amountMinor: "1699" }],
    ["impossible date", { billingAnchorDate: "2025-02-30" }],
    ["unknown currency", { currency: "JPY" }],
    ["unsafe link", { websiteUrl: "javascript:alert(1)" }],
    ["bad timestamp", { createdAt: "yesterday" }],
    ["missing id", { id: "" }],
  ])("rejects %s", (_label, override) => {
    expect(storedSubscriptionSchema.safeParse({ ...DEMO_SUBSCRIPTIONS[0], ...override }).success).toBe(false);
  });
});

