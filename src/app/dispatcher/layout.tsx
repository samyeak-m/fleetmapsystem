import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function DispatcherLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="dispatcher">{children}</DashboardShell>;
}
