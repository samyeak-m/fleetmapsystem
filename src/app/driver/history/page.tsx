"use client";
import { DispatchBoard } from "@/features/dispatch/dispatch-board";
import { useAuth } from "@/lib/auth/context";

export default function DriverHistoryPage() {
  const { user } = useAuth();
  return (
    <DispatchBoard
      title="Delivery history"
      description="Your delivered and failed deliveries, newest first."
      sections={["done"]}
      driverName={user?.name ?? ""}
    />
  );
}
