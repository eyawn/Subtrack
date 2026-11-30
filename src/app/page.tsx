import { DashboardView } from "@/components/dashboard/dashboard-view";
import { DemoNotice } from "@/components/dashboard/demo-notice";
import { DEMO_SUBSCRIPTIONS } from "@/lib/demo/sample-data";

// Server Component: renders the static page frame and hands plain data to the
// interactive client dashboard. Phase 2 replaces DEMO_SUBSCRIPTIONS with
// browser-stored data.
export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          What you pay on repeat, what&apos;s coming up, and where it goes.
        </p>
      </header>
      <DemoNotice />
      <DashboardView subscriptions={DEMO_SUBSCRIPTIONS} />
    </div>
  );
}
