"use client";
import { PageHeader } from "@/components/layout/page-header";
import { AddVehicleDialog } from "@/features/create/create-dialogs";
import { Card, CardContent } from "@/components/ui/card";
import { VehiclesTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { useVehicles } from "@/lib/api/hooks";

export default function TransportVehiclesPage() {
  const { data, isLoading } = useVehicles();
  return (
    <div>
      <PageHeader title="Vehicles" description="Fleet specifications and current availability. Conflicting assignments never show as available." action={<AddVehicleDialog />} />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <VehiclesTable vehicles={data ?? []} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
