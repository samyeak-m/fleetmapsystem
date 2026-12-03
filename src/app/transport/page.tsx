"use client";
import Link from "next/link";
import { CheckCircle2, Truck, Wrench, Route } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/common/misc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VehiclesTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { useVehicles } from "@/lib/api/hooks";

export default function TransportOverview() {
  const { data, isLoading } = useVehicles();
  const v = data ?? [];
  const available = v.filter((x) => x.availability === "available").length;
  const onDelivery = v.filter((x) => x.availability === "on_delivery").length;
  const maintenance = v.filter((x) => x.availability === "under_maintenance").length;

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Your fleet, availability and delivery work."
        action={<Button asChild><Link href="/transport/vehicles"><Truck className="size-4" /> Manage fleet</Link></Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Vehicles" value={isLoading ? "—" : v.length} icon={<Truck />} />
        <StatCard label="Available" value={isLoading ? "—" : available} icon={<CheckCircle2 />} />
        <StatCard label="On delivery" value={isLoading ? "—" : onDelivery} icon={<Route />} />
        <StatCard label="In maintenance" value={isLoading ? "—" : maintenance} icon={<Wrench />} />
      </div>
      <Card className="mt-6">
        <CardHeader className="border-b"><CardTitle>Fleet</CardTitle></CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <VehiclesTable vehicles={v} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
