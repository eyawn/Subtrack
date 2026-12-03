import { z } from "zod";
import { parseISODate, type ISODate } from "@/lib/dates/iso-date";
import { CURRENCIES, DEFAULT_CURRENCY, isCurrency } from "@/lib/money/currency";
import { minorToDecimalString } from "@/lib/money/format";
import { MAX_AMOUNT_MINOR, parseMoneyInput } from "@/lib/money/parse";
import { BILLING_CYCLES, CATEGORIES, SUBSCRIPTION_STATUSES, type Subscription } from "@/types/subscription";

export const NAME_MAX_LENGTH = 100;
export const NOTES_MAX_LENGTH = 1000;
export const URL_MAX_LENGTH = 2048;
export const REMINDER_MAX_DAYS = 365;

/** Everything the user controls. The app adds id, createdAt and updatedAt. */
export type SubscriptionInput = Omit<Subscription, "id" | "createdAt" | "updatedAt">;

/** Only http: and https: links are allowed (blocks javascript:, data:, ftp:, …). */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false; // new URL() throws on anything that isn't a full URL
  }
}

/** A "YYYY-MM-DD" string that is a real calendar date, converted to ISODate. */
const isoDateSchema = z.string().transform((value, ctx): ISODate => {
  const date = parseISODate(value);
  if (!date) {
    ctx.addIssue({ code: "custom", message: "Enter a valid date." });
    return z.NEVER;
  }
  return date;
});

/**
 * FORM schema: validates what the form sends (every field is a string, exactly
 * as typed) and converts it into a clean SubscriptionInput:
 *   "12.99" → 1299 cents,  "" → null,  "7" → 7,  "  Netflix " → "Netflix"
 */
export const subscriptionFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Enter a name." })
      .max(NAME_MAX_LENGTH, { error: `Keep the name to ${NAME_MAX_LENGTH} characters or fewer.` }),
    amount: z.string(), // checked below, because the allowed decimals depend on the currency
    currency: z.enum(CURRENCIES, { error: "Choose a currency." }),
    billingCycle: z.enum(BILLING_CYCLES, { error: "Choose a billing cycle." }),
    category: z.enum(CATEGORIES, { error: "Choose a category." }),
    billingAnchorDate: isoDateSchema,
    status: z.enum(SUBSCRIPTION_STATUSES, { error: "Choose a status." }),
    websiteUrl: z
      .string()
      .trim()
      .max(URL_MAX_LENGTH, { error: "That web address is too long." })
      .refine((value) => value === "" || isHttpUrl(value), {
        error: "Enter a full web address starting with http:// or https://.",
      })
      .transform((value) => (value === "" ? null : value)),
    notes: z
      .string()
      .trim()
      .max(NOTES_MAX_LENGTH, { error: `Keep notes to ${NOTES_MAX_LENGTH} characters or fewer.` })
      .transform((value) => (value === "" ? null : value)),
    reminderDaysBefore: z
      .string()
      .trim()
      .refine((value) => value === "" || (/^\d{1,3}$/.test(value) && Number(value) <= REMINDER_MAX_DAYS), {
        error: `Enter a whole number of days from 0 to ${REMINDER_MAX_DAYS}, or leave it blank.`,
      })
      .transform((value) => (value === "" ? null : Number(value))),
  })
  // Runs even when other fields have errors, so all problems show at once.
  .superRefine((values, ctx) => {
    if (!isCurrency(values.currency)) return; // the currency field already has an error
    const money = parseMoneyInput(values.amount, values.currency);
    if (!money.ok) {
      ctx.addIssue({ code: "custom", path: ["amount"], message: money.message });
    }
  })
  .transform((values, ctx): SubscriptionInput => {
    const money = parseMoneyInput(values.amount, values.currency);
    if (!money.ok) {
      // Unreachable (superRefine already rejected it), but keeps TypeScript and us honest.
      ctx.addIssue({ code: "custom", path: ["amount"], message: money.message });
      return z.NEVER;
    }
    return {
      name: values.name,
      amountMinor: money.amountMinor,
      currency: values.currency,
      billingCycle: values.billingCycle,
      category: values.category,
      billingAnchorDate: values.billingAnchorDate,
      status: values.status,
      websiteUrl: values.websiteUrl,
      notes: values.notes,
      reminderDaysBefore: values.reminderDaysBefore,
    };
  });

/** The raw, all-string shape of the form (what the inputs hold). */
export type SubscriptionFormValues = z.input<typeof subscriptionFormSchema>;

/** Blank form for "Add subscription". */
export function emptyFormValues(today: ISODate): SubscriptionFormValues {
  return {
    name: "",
    amount: "",
    currency: DEFAULT_CURRENCY,
    billingCycle: "monthly",
    category: "Other",
    billingAnchorDate: today,
    status: "active",
    websiteUrl: "",
    notes: "",
    reminderDaysBefore: "",
  };
}

/** Pre-filled form for "Edit subscription" — the reverse of the form schema. */
export function toFormValues(subscription: Subscription): SubscriptionFormValues {
  return {
    name: subscription.name,
    amount: minorToDecimalString(subscription.amountMinor, subscription.currency),
    currency: subscription.currency,
    billingCycle: subscription.billingCycle,
    category: subscription.category,
    billingAnchorDate: subscription.billingAnchorDate,
    status: subscription.status,
    websiteUrl: subscription.websiteUrl ?? "",
    notes: subscription.notes ?? "",
    reminderDaysBefore: subscription.reminderDaysBefore === null ? "" : String(subscription.reminderDaysBefore),
  };
}

/**
 * STORED schema: checks a complete Subscription read back from storage
 * (localStorage now, an API response later). Never trust saved data blindly —
 * it may be from an older version or edited by hand.
 */
export const storedSubscriptionSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(NAME_MAX_LENGTH),
  amountMinor: z.number().int().min(0).max(MAX_AMOUNT_MINOR),
  currency: z.enum(CURRENCIES),
  billingCycle: z.enum(BILLING_CYCLES),
  category: z.enum(CATEGORIES),
  billingAnchorDate: isoDateSchema,
  status: z.enum(SUBSCRIPTION_STATUSES),
  websiteUrl: z.string().max(URL_MAX_LENGTH).refine(isHttpUrl).nullable(),
  notes: z.string().max(NOTES_MAX_LENGTH).nullable(),
  reminderDaysBefore: z.number().int().min(0).max(REMINDER_MAX_DAYS).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});