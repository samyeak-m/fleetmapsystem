"use client";
import Link from "next/link";
import { CheckCircle2, Gauge, Route, Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VehiclesTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";
import { AddVehicleDialog } from "@/features/create/create-dialogs";
import { useVehicles } from "@/lib/api/hooks";

const ICONS = { vehicles: <Truck />, available: <CheckCircle2 />, util: <Gauge />, trips: <Route /> };

export default function TransportOverview() {
  const { data, isLoading } = useVehicles();

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="Your fleet, availability and delivery work." action={<AddVehicleDialog />} />

      <OverviewDashboard role="transport" icons={ICONS} />

      <Card className="gap-0 overflow-hidden">
        <CardHeader className="flex-row items-center justify-between border-b py-4 [.border-b]:pb-4">
          <CardTitle>Fleet</CardTitle>
          <Button variant="ghost" size="sm" asChild><Link href="/transport/vehicles">View all</Link></Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <VehiclesTable vehicles={data ?? []} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
