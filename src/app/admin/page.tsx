"use client";
import { Package, Truck, Users, Warehouse } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/common/misc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RoadConditionsTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts, useSuppliers, useVehicles, useRoadConditions } from "@/lib/api/hooks";

export default function AdminOverview() {
  const { data: products } = useProducts({ perPage: 100 });
  const { data: suppliers } = useSuppliers();
  const { data: vehicles } = useVehicles();
  const { data: roads, isLoading } = useRoadConditions();

  return (
    <div>
      <PageHeader title="Overview" description="Platform health across marketplace and logistics." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={128} sub="demo figure" icon={<Users />} />
        <StatCard label="Suppliers" value={suppliers?.length ?? "—"} icon={<Warehouse />} />
        <StatCard label="Products" value={products?.total ?? "—"} icon={<Package />} />
        <StatCard label="Vehicles" value={vehicles?.length ?? "—"} icon={<Truck />} />
      </div>

      <Card className="mt-6">
        <CardHeader className="border-b"><CardTitle>Road conditions needing attention</CardTitle></CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <RoadConditionsTable reports={(roads ?? []).filter((r) => r.state === "active_closure" || r.state === "unverified" || r.state === "current")} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
