import { cn } from "@/lib/cn";
import { STATUS_LABELS, type SubscriptionStatus } from "@/types/subscription";

const STYLES: Readonly<Record<SubscriptionStatus, string>> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30",
  paused: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
};

export function StatusBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", STYLES[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
}
