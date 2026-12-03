"use client";
import { PageHeader } from "@/components/layout/page-header";
import { AddWarehouseDialog } from "@/features/create/create-dialogs";
import { Card, CardContent } from "@/components/ui/card";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Skeleton } from "@/components/ui/skeleton";
import { VALLEY_CENTER } from "@/mocks/geo";
import { useWarehouses } from "@/lib/api/hooks";

export default function SupplierWarehousesPage() {
  const { data, isLoading } = useWarehouses();
  const markers: MapMarker[] =
    data?.map((w) => ({ id: w.id, lng: w.lng, lat: w.lat, label: w.name, kind: "warehouse" as const })) ?? [];

  return (
    <div>
      <PageHeader title="Warehouses" description="Your pickup locations. Delivery routes start from here." action={<AddWarehouseDialog />} />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="h-[420px] overflow-hidden rounded-lg border border-border shadow-xs">
          <MapCanvas center={VALLEY_CENTER} zoom={11.5} markers={markers} className="size-full" />
        </div>
        <div className="space-y-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)
            : data?.map((w) => (
                <Card key={w.id}>
                  <CardContent className="p-4">
                    <p className="text-sm font-medium">{w.name}</p>
                    <p className="text-xs text-muted-foreground">{w.district}</p>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">{w.lat.toFixed(4)}, {w.lng.toFixed(4)}</p>
                  </CardContent>
                </Card>
              ))}
        </div>
      </div>
    </div>
  );
}
