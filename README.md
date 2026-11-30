# SubTrack

Track your subscriptions and recurring bills: see what you pay on repeat, what it costs per month and year, and which payments are coming up.

> **Status: Phase 1 of 5.** The dashboard works with built-in sample data. Adding and editing subscriptions, saving data, accounts, and import/export are planned for later phases. See [Roadmap](#roadmap).

## The everyday problem

Streaming, software, gym, phone, utilities… recurring charges add up quietly and renew on different schedules. SubTrack answers:

- What recurring payments do I have?
- Roughly how much am I spending each month and year?
- What's due in the next 30 days?
- Which ones might I want to cancel?

SubTrack **does not** connect to bank accounts, store card details, or cancel anything with a provider. "Paused" and "cancelled" only change what SubTrack tracks.

## Implemented (Phase 1)

- Responsive dashboard: desktop sidebar plus table; mobile top bar plus cards
- Summary cards: estimated monthly and yearly cost, active count, and amount due in the next 30 days
- Totals kept **separate per currency** (CAD, USD, EUR, GBP), never added together
- Upcoming payments list that includes every occurrence in the window (a weekly bill appears several times)
- Category spending bar chart per currency, with a text summary and an accessible data table
- Subscription list sorted by status and next payment date
- Light and dark themes (follows the OS by default, remembers your choice, no flash on load)
- Loading skeleton, empty states, skip link, visible focus rings, and reduced-motion support
- Fictional sample data that includes weekly, monthly, yearly, free, paused, cancelled, end-of-month and leap-day cases

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Recharts · Lucide icons · Vitest.
Planned for later phases: Zod, React Hook Form, PostgreSQL + Prisma, OAuth authentication, React Testing Library, Playwright, GitHub Actions.

## Local setup

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Start the dev server                      |
| `npm test`          | Run unit tests once (Vitest)              |
| `npm run test:watch`| Re-run tests on file changes              |
| `npm run typecheck` | TypeScript check with no output files     |
| `npm run lint`      | ESLint (Next.js core-web-vitals rules)    |
| `npm run build`     | Production build                          |

Phase 1 needs no environment variables or database.

## Screenshots

_Add real screenshots here._ Run `npm run dev`, capture the dashboard at desktop width (about 1366px) and mobile width (about 390px) in both themes, save them to `docs/screenshots/`, and embed them:

```md
![Dashboard, desktop, light](docs/screenshots/dashboard-desktop-light.png)
```

## Architecture

```
src/
  app/                 layout.tsx (theme script, shell), page.tsx (dashboard), globals.css
  components/
    layout/            AppShell, NavLinks, ThemeToggle
    dashboard/         DashboardView (client boundary), SummaryCards, UpcomingPayments, CategorySpendingChart
    subscriptions/     SubscriptionList, StatusBadge
    ui/                Card, EmptyState
  hooks/               useToday, usePrefersReducedMotion
  lib/
    money/             currency list, parseMoneyInput, formatMoney
    dates/             ISO date-only helpers, recurrence rules, relative labels
    subscriptions/     estimates (normalization and totals), schedule (next and upcoming payments)
    demo/              sample data (fictional)
  types/               Subscription domain type and enum lists
tests/unit/            Vitest tests for all of lib/
```

All calculations are **pure functions** in `src/lib`, with "today" passed in as an argument. The UI only calls them and displays the result. That makes the rules easy to test, and they'll work unchanged with localStorage (Phase 2) and the database (Phase 3).

**Server vs client components.** `page.tsx` and `AppShell` are Server Components. `DashboardView` is the client boundary because it needs the *browser's* date. The server doesn't know the visitor's time zone: at 11 p.m. in Toronto it's already tomorrow in UTC. So the server sends a loading skeleton, and the browser renders the dates. This avoids React hydration mismatches.

## Money and recurrence design decisions

**Money**
- Stored as integer minor units (`amountMinor: 1299` = $12.99). Floats are never the source of truth.
- `parseMoneyInput` converts text to cents using string math and **rejects** extra decimals (`12.999`) instead of rounding them.
- Normalized estimates: weekly × 52, monthly × 12, yearly × 1 per year, and monthly = yearly ÷ 12. Yearly values are exact integers. Totals add up the yearly integers and divide once. Rounding happens only in `formatMoney`, at display time.
- These are **estimates**, not what a specific calendar month will charge. "Due in next 30 days" is different: it adds up the actual scheduled amounts.
- Different currencies are never added together (there's no conversion).

**Dates**
- Billing dates are date-only `YYYY-MM-DD` strings (a branded `ISODate` type), never `Date` objects. `new Date("2026-03-14")` means UTC midnight, which shows as March 13 in the Americas.
- Each occurrence is computed from the original anchor (`occurrence n = anchor + n cycles`), so dates never drift:
  - Monthly anchor on the 31st → Feb 28/29, Apr 30, then back to the 31st.
  - Yearly anchor on Feb 29 → Feb 28 in non-leap years.
- **Next payment** = first scheduled occurrence on or after today.
- **Next 30 days** = today through today + 29.
- Paused and cancelled subscriptions have no next payment and don't count toward estimates.
- A past scheduled date is **not** treated as a payment that happened.

## Security considerations (Phase 1)

No server data, accounts or secrets yet. Sample data is fictional. User text is rendered through React (escaped), never as raw HTML. The only inline script is the static theme initializer. Authentication, per-user data scoping, server validation and rate limiting arrive in Phase 3 and Phase 5.

## Known limitations

- Data is fixed sample data; nothing can be added, edited or saved yet.
- There is no "Add subscription" button yet. It arrives with the form in Phase 2.
- Dates use the browser's local time zone. A per-user time zone setting comes with accounts in Phase 3.

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Setup, domain types, money and date utilities, dashboard with sample data | ✅ Done |
| 2 | Add/edit/delete, validation, search/filter/sort, localStorage persistence | Planned |
| 3 | PostgreSQL + Prisma, OAuth authentication, per-user data, migrations, seed | Planned |
| 4 | Analytics, CSV import/export, calendar (.ics) export, optional email reminders | Planned |
| 5 | Component and end-to-end tests, accessibility and security review, CI, deployment docs | Planned |
