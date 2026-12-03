"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { primaryButton, secondaryButton } from "@/components/ui/button-styles";
import { cn } from "@/lib/cn";
import { CURRENCIES } from "@/lib/money/currency";
import type { ActionResult } from "@/lib/storage/subscription-store";
import {
  NOTES_MAX_LENGTH,
  subscriptionFormSchema,
  type SubscriptionFormValues,
  type SubscriptionInput,
} from "@/lib/validation/subscription-schema";
import {
  BILLING_CYCLE_LABELS,
  BILLING_CYCLES,
  CATEGORIES,
  STATUS_LABELS,
  SUBSCRIPTION_STATUSES,
} from "@/types/subscription";

type FieldName = keyof SubscriptionFormValues;

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 aria-[invalid=true]:border-red-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:aria-[invalid=true]:border-red-400";

interface SubscriptionFormProps {
  initialValues: SubscriptionFormValues;
  submitLabel: string;
  /** Returns whether saving worked; on failure the reason is shown in the form. */
  onSubmit: (input: SubscriptionInput) => ActionResult;
  onCancel: () => void;
}

/**
 * Add/edit form. React Hook Form tracks the inputs; the shared Zod schema
 * (the same rules the tests check) decides what's valid and converts the
 * strings into a clean SubscriptionInput before onSubmit sees them.
 */
export function SubscriptionForm({ initialValues, submitLabel, onSubmit, onCancel }: SubscriptionFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SubscriptionFormValues, unknown, SubscriptionInput>({
    resolver: zodResolver(subscriptionFormSchema),
    defaultValues: initialValues,
    mode: "onTouched", // validate a field once the user leaves it, then as they type
  });

  const fieldId = (name: FieldName) => `${formId}-${name}`;

  /** Accessibility wiring for an input: its id, invalid state, and which messages describe it. */
  function a11y(name: FieldName, hasHint = false) {
    const describedBy = [errors[name] ? `${fieldId(name)}-error` : null, hasHint ? `${fieldId(name)}-hint` : null]
      .filter(Boolean)
      .join(" ");
    return {
      id: fieldId(name),
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": describedBy || undefined,
    };
  }

  const submit = handleSubmit((input) => {
    const result = onSubmit(input);
    if (!result.ok) setError("root", { type: "save", message: result.reason });
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {errors.root?.message ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          {errors.root.message}
        </p>
      ) : null}

      <Field label="Name" htmlFor={fieldId("name")} error={errors.name?.message} errorId={`${fieldId("name")}-error`}>
        <input type="text" autoComplete="off" data-autofocus className={inputClass} {...a11y("name")} {...register("name")} />
      </Field>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Field label="Amount" htmlFor={fieldId("amount")} error={errors.amount?.message} errorId={`${fieldId("amount")}-error`}>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="12.99"
            className={inputClass}
            {...a11y("amount")}
            {...register("amount")}
          />
        </Field>
        <Field label="Currency" htmlFor={fieldId("currency")} error={errors.currency?.message} errorId={`${fieldId("currency")}-error`}>
          <select className={inputClass} {...a11y("currency")} {...register("currency")}>
            {CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label="Billing cycle"
          htmlFor={fieldId("billingCycle")}
          error={errors.billingCycle?.message}
          errorId={`${fieldId("billingCycle")}-error`}
        >
          <select className={inputClass} {...a11y("billingCycle")} {...register("billingCycle")}>
            {BILLING_CYCLES.map((cycle) => (
              <option key={cycle} value={cycle}>
                {BILLING_CYCLE_LABELS[cycle]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Category" htmlFor={fieldId("category")} error={errors.category?.message} errorId={`${fieldId("category")}-error`}>
          <select className={inputClass} {...a11y("category")} {...register("category")}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        label="Billing date"
        htmlFor={fieldId("billingAnchorDate")}
        error={errors.billingAnchorDate?.message}
        errorId={`${fieldId("billingAnchorDate")}-error`}
        hint="Any date this was (or will be) charged. Future payment dates are calculated from it."
        hintId={`${fieldId("billingAnchorDate")}-hint`}
      >
        <input type="date" className={inputClass} {...a11y("billingAnchorDate", true)} {...register("billingAnchorDate")} />
      </Field>

      <Field
        label="Status"
        htmlFor={fieldId("status")}
        error={errors.status?.message}
        errorId={`${fieldId("status")}-error`}
        hint="Changes tracking in SubTrack only. It doesn't pause billing or cancel the actual service."
        hintId={`${fieldId("status")}-hint`}
      >
        <select className={inputClass} {...a11y("status", true)} {...register("status")}>
          {SUBSCRIPTION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Website (optional)"
        htmlFor={fieldId("websiteUrl")}
        error={errors.websiteUrl?.message}
        errorId={`${fieldId("websiteUrl")}-error`}
      >
        <input
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://"
          className={inputClass}
          {...a11y("websiteUrl")}
          {...register("websiteUrl")}
        />
      </Field>

      <Field
        label="Reminder, days before (optional)"
        htmlFor={fieldId("reminderDaysBefore")}
        error={errors.reminderDaysBefore?.message}
        errorId={`${fieldId("reminderDaysBefore")}-error`}
        hint="Saved for future reminders. SubTrack doesn't send reminders yet."
        hintId={`${fieldId("reminderDaysBefore")}-hint`}
      >
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          className={cn(inputClass, "max-w-32")}
          {...a11y("reminderDaysBefore", true)}
          {...register("reminderDaysBefore")}
        />
      </Field>

      <Field
        label="Notes (optional)"
        htmlFor={fieldId("notes")}
        error={errors.notes?.message}
        errorId={`${fieldId("notes")}-error`}
        hint={`Up to ${NOTES_MAX_LENGTH.toLocaleString("en-CA")} characters.`}
        hintId={`${fieldId("notes")}-hint`}
      >
        <textarea rows={3} className={cn(inputClass, "resize-y")} {...a11y("notes", true)} {...register("notes")} />
      </Field>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end dark:border-slate-800">
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Cancel
        </button>
        {/* Disabled while saving so a double-click can't create two copies. */}
        <button type="submit" disabled={isSubmitting} className={primaryButton}>
          {isSubmitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  errorId: string;
  hint?: string;
  hintId?: string;
  children: ReactNode;
}

function Field({ label, htmlFor, error, errorId, hint, hintId, children }: FieldProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={hintId} className="text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
