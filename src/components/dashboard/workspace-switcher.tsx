"use client";

import { RotateCcw } from "lucide-react";
import { ghostButton } from "@/components/ui/button-styles";
import { cn } from "@/lib/cn";
import type { Workspace } from "@/lib/storage/subscription-storage";

const OPTIONS: ReadonlyArray<{ value: Workspace; label: string }> = [
  { value: "demo", label: "Demo" },
  { value: "personal", label: "My data" },
];

export function WorkspaceSwitcher({
  workspace,
  onSwitch,
  onResetDemo,
}: {
  workspace: Workspace;
  onSwitch: (workspace: Workspace) => void;
  onResetDemo: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Data shown" className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
        {OPTIONS.map(({ value, label }) => {
          const pressed = value === workspace;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={pressed}
              onClick={() => onSwitch(value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium motion-safe:transition-colors",
                pressed
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      {workspace === "demo" ? (
        <button type="button" onClick={onResetDemo} className={ghostButton}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Reset demo
        </button>
      ) : null}
    </div>
  );
}
