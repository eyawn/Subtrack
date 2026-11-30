function Block({ className }: { className: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white motion-safe:animate-pulse dark:border-slate-800 dark:bg-slate-900 ${className}`} />;
}

/** Placeholder shown for the brief moment before the browser's local date is known. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading dashboard…</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Block key={i} className="h-36" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Block className="h-96 lg:col-span-3" />
        <Block className="h-96 lg:col-span-2" />
      </div>
      <Block className="h-80" />
    </div>
  );
}
