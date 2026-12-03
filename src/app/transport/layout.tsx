import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function TransportLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="transport">{children}</DashboardShell>;
}
