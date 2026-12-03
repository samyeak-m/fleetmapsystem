import { DriverShell } from "@/components/layout/driver-shell";

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return <DriverShell>{children}</DriverShell>;
}
