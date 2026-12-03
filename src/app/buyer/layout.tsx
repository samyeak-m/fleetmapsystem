import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function BuyerLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="buyer">{children}</DashboardShell>;
}
