import { DashboardView } from "@/components/dashboard/dashboard-view";

// Server Component: just the page frame. Everything that depends on the
// browser (today's date, data saved in localStorage) lives in DashboardView.
export default function DashboardPage() {
  return <DashboardView />;
}
