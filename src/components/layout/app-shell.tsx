import { Repeat } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 rounded-lg text-base font-semibold tracking-tight">
      <span className="inline-flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
        <Repeat className="size-4" aria-hidden="true" />
      </span>
      SubTrack
    </Link>
  );
}

/** Desktop: fixed sidebar. Mobile: compact top bar. Server Component; only the nav and toggle are interactive. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-slate-900 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside className="hidden border-r border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:gap-6 md:p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="px-1 pt-1">
          <Brand />
        </div>
        <nav aria-label="Main">
          <NavLinks orientation="vertical" />
        </nav>
        <div className="mt-auto flex items-center justify-between px-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">Theme</span>
          <ThemeToggle />
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/90">
        <Brand />
        <div className="flex items-center gap-2">
          <nav aria-label="Main">
            <NavLinks orientation="horizontal" />
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}
