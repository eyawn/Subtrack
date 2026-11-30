import { describe, expect, it } from "vitest";
import { formatMoney, minorToDecimalString } from "@/lib/money/format";
import { MAX_AMOUNT_MINOR, parseMoneyInput } from "@/lib/money/parse";

describe("parseMoneyInput", () => {
  it.each<[string, number]>([
    ["0", 0],
    ["12", 1200],
    ["12.5", 1250],
    ["12.50", 1250],
    ["12.99", 1299],
    ["0.01", 1],
    [".5", 50],
    ["  7.25  ", 725],
    ["007.10", 710],
    ["1000000", MAX_AMOUNT_MINOR],
  ])("parses %j as %i minor units", (input, expected) => {
    expect(parseMoneyInput(input, "CAD")).toEqual({ ok: true, amountMinor: expected });
  });

  it("avoids floating-point error (0.29 × 100 is 28.999… in floats)", () => {
    expect(parseMoneyInput("0.29", "USD")).toEqual({ ok: true, amountMinor: 29 });
    expect(parseMoneyInput("1.15", "USD")).toEqual({ ok: true, amountMinor: 115 });
  });

  it("rejects empty input", () => {
    expect(parseMoneyInput("   ", "CAD")).toMatchObject({ ok: false, error: "empty" });
  });

  it("rejects more decimals than the currency supports instead of rounding", () => {
    expect(parseMoneyInput("12.999", "CAD")).toMatchObject({ ok: false, error: "too_many_decimals" });
    expect(parseMoneyInput("0.001", "GBP")).toMatchObject({ ok: false, error: "too_many_decimals" });
  });

  it.each(["-5", "+5", "1,299.00", "$12", "12.", "1e3", "abc", "12.3.4", "."])("rejects %j", (input) => {
    expect(parseMoneyInput(input, "CAD")).toMatchObject({ ok: false, error: "invalid_format" });
  });

  it("rejects amounts above the maximum", () => {
    expect(parseMoneyInput("1000000.01", "CAD")).toMatchObject({ ok: false, error: "too_large" });
    expect(parseMoneyInput("99999999999999999999", "CAD")).toMatchObject({ ok: false, error: "too_large" });
  });
});

describe("formatMoney", () => {
  it("formats minor units with Intl.NumberFormat", () => {
    expect(formatMoney(123457, "USD", "en-US")).toBe("$1,234.57");
    expect(formatMoney(0, "USD", "en-US")).toBe("$0.00");
  });

  it("rounds fractional estimates only at display time", () => {
    // weekly $10.00 → monthly estimate 52000 / 12 = 4333.33… cents
    expect(formatMoney(52000 / 12, "USD", "en-US")).toBe("$43.33");
    expect(formatMoney(100.5, "USD", "en-US")).toBe("$1.01");
  });

  it("labels currencies distinctly in the default en-CA locale", () => {
    expect(formatMoney(1699, "CAD")).toBe("$16.99");
    expect(formatMoney(11900, "USD")).toBe("US$119.00");
  });
});

describe("minorToDecimalString", () => {
  it.each<[number, string]>([
    [0, "0.00"],
    [5, "0.05"],
    [1299, "12.99"],
    [100000, "1000.00"],
  ])("converts %i to %j", (minor, expected) => {
    expect(minorToDecimalString(minor, "CAD")).toBe(expected);
  });

  it("round-trips with parseMoneyInput", () => {
    for (const minor of [0, 1, 99, 1299, 8450, MAX_AMOUNT_MINOR]) {
      expect(parseMoneyInput(minorToDecimalString(minor, "EUR"), "EUR")).toEqual({ ok: true, amountMinor: minor });
    }
  });

  it("rejects non-integer or negative input", () => {
    expect(() => minorToDecimalString(1.5, "CAD")).toThrow(RangeError);
    expect(() => minorToDecimalString(-1, "CAD")).toThrow(RangeError);
  });
});
