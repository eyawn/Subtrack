"use client";

import { Plus, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { SubscriptionForm } from "@/components/subscriptions/subscription-form";
import { SubscriptionList } from "@/components/subscriptions/subscription-list";
import { primaryButton } from "@/components/ui/button-styles";
import { Dialog } from "@/components/ui/dialog";
import { subscriptionActions, useSubscriptions } from "@/hooks/use-subscriptions";
import { useToday } from "@/hooks/use-today";
import type { ISODate } from "@/lib/dates/iso-date";
import { upcomingWindow } from "@/lib/dates/recurrence";
import type { Workspace } from "@/lib/storage/subscription-storage";
import { categorySpendingByCurrency, estimateTotalsByCurrency, isActive } from "@/lib/subscriptions/estimates";
import {
  UPCOMING_WINDOW_DAYS,
  upcomingPayments,
  upcomingTotalsByCurrency,
  withNextPaymentDates,
} from "@/lib/subscriptions/schedule";
import { emptyFormValues, toFormValues, type SubscriptionInput } from "@/lib/validation/subscription-schema";
import type { Subscription } from "@/types/subscription";
import { CategorySpendingChart } from "./category-spending-chart";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { DemoNotice } from "./demo-notice";
import { SummaryCards } from "./summary-cards";
import { UpcomingPayments } from "./upcoming-payments";
import { WorkspaceSwitcher } from "./workspace-switcher";

type Editor = { mode: "add" } | { mode: "edit"; subscription: Subscription } | null;

/**
 * Client boundary for the dashboard. It waits for two browser-only things —
 * the local "today" and the saved subscriptions — showing a skeleton until both
 * are ready, so server HTML and the first browser render always match.
 */
export function DashboardView() {
  const today = useToday();
  const store = useSubscriptions();
  const [editor, setEditor] = useState<Editor>(null);
  const [announcement, setAnnouncement] = useState("");

  function handleSave(input: SubscriptionInput) {
    const result =
      editor?.mode === "edit" ? subscriptionActions.update(editor.subscription.id, input) : subscriptionActions.add(input);
    if (result.ok) {
      setAnnouncement(editor?.mode === "edit" ? `Saved changes to ${input.name}.` : `Added ${input.name}.`);
      setEditor(null);
    }
    return result;
  }

  function handleSwitch(workspace: Workspace) {
    subscriptionActions.switchWorkspace(workspace);
    setAnnouncement(workspace === "demo" ? "Showing demo data." : "Showing your data.");
  }

  function handleResetDemo() {
    if (!window.confirm("Reset the demo to the original sample data? Your own data isn't affected.")) return;
    const result = subscriptionActions.resetDemo();
    setAnnouncement(result.ok ? "Demo reset to the sample data." : result.reason);
  }

  const isReady = today !== null && store.status === "ready";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            What you pay on repeat, what&apos;s coming up, and where it goes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {store.status === "ready" ? (
            <WorkspaceSwitcher workspace={store.workspace} onSwitch={handleSwitch} onResetDemo={handleResetDemo} />
          ) : null}
          <button type="button" onClick={() => setEditor({ mode: "add" })} disabled={!isReady} className={primaryButton}>
            <Plus className="size-4" aria-hidden="true" />
            Add subscription
          </button>
        </div>
      </header>

      {/* Screen readers announce changes here; sighted users see a short confirmation. */}
      <p role="status" aria-live="polite" className="min-h-5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
        {announcement}
      </p>

      {store.status === "ready" && store.warning ? (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="flex-1">{store.warning}</p>
          <button
            type="button"
            onClick={subscriptionActions.dismissWarning}
            aria-label="Dismiss warning"
            className="rounded-md p-0.5 hover:bg-amber-100 dark:hover:bg-amber-500/20"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {store.status === "ready" && store.workspace === "demo" ? <DemoNotice /> : null}

      {today === null || store.status !== "ready" ? (
        <DashboardSkeleton />
      ) : (
        <DashboardContent
          subscriptions={store.subscriptions}
          today={today}
          onEdit={(subscription) => setEditor({ mode: "edit", subscription })}
        />
      )}

      <Dialog
        open={editor !== null}
        onClose={() => setEditor(null)}
        title={editor?.mode === "edit" ? "Edit subscription" : "Add subscription"}
        description="Amounts are what you're charged each billing cycle."
      >
        {editor && today ? (
          <SubscriptionForm
            key={editor.mode === "edit" ? editor.subscription.id : "new"}
            initialValues={editor.mode === "edit" ? toFormValues(editor.subscription) : emptyFormValues(today)}
            submitLabel={editor.mode === "edit" ? "Save changes" : "Add subscription"}
            onSubmit={handleSave}
            onCancel={() => setEditor(null)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

/** Pure render of the dashboard for a given "today" — easy to test with a fixed date. */
export function DashboardContent({
  subscriptions,
  today,
  onEdit,
}: {
  subscriptions: readonly Subscription[];
  today: ISODate;
  onEdit: (subscription: Subscription) => void;
}) {
  const dueWindow = upcomingWindow(today, UPCOMING_WINDOW_DAYS);
  const payments = upcomingPayments(subscriptions, today, UPCOMING_WINDOW_DAYS);
  const activeCount = subscriptions.filter(isActive).length;

  return (
    <div className="space-y-6">
      <SummaryCards
        estimates={estimateTotalsByCurrency(subscriptions)}
        upcomingTotals={upcomingTotalsByCurrency(payments)}
        upcomingCount={payments.length}
        activeCount={activeCount}
        inactiveCount={subscriptions.length - activeCount}
        dueWindow={dueWindow}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <UpcomingPayments className="lg:col-span-3" payments={payments} today={today} dueWindow={dueWindow} />
        <CategorySpendingChart className="lg:col-span-2" breakdown={categorySpendingByCurrency(subscriptions)} />
      </div>
      <SubscriptionList rows={withNextPaymentDates(subscriptions, today)} today={today} onEdit={onEdit} />
    </div>
  );
}
