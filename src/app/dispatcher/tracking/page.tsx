"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Info, Radio } from "lucide-react";
import type { LatLng, Order } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { JOBS } from "@/features/driver/jobs";
import { useOrders, useProducts, useWarehouses } from "@/lib/api/hooks";
import { formatDistanceKm, formatDuration, formatNumber, unitLabel } from "@/lib/formatting";
import { DISTRICT_CENTRES, VALLEY_CENTER, routeOnRoads } from "@/mocks/geo";
import { cn } from "@/lib/utils";

const ACTIVE = ["assigned", "ready_for_pickup", "picked_up", "in_transit"];
const AVG_KMH = 24;

type Stop = { name: string; at: LatLng };

export default function DispatcherTrackingPage() {
  const { data: orders, isLoading } = useOrders();
  const { data: catalogue } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();
  const active = (orders ?? []).filter((o) => ACTIVE.includes(o.status));
  const [picked, setPicked] = React.useState<string>();
  const order = active.find((o) => o.id === picked) ?? active[0];

  // Exact stops when the driver app has them; otherwise the product's warehouse and the district centre.
  function stops(o: Order): { pickup: Stop | null; dest: Stop | null } {
    const job = JOBS.find((j) => j.id === o.code);
    if (job) return { pickup: job.pickup, dest: job.dest };
    const product = catalogue?.items.find((p) => p.name === o.productName && p.supplierName === o.supplierName);
    const w = warehouses?.find((x) => x.id === product?.warehouseId);
    const centre = DISTRICT_CENTRES[o.destinationDistrict];
    return {
      pickup: w ? { name: w.name, at: { lat: w.lat, lng: w.lng } } : null,
      dest: centre ? { name: `${o.destinationDistrict} (district centre)`, at: centre } : null,
    };
  }

  const leg = order ? stops(order) : { pickup: null, dest: null };
  const route = useQuery({
    queryKey: ["dispatch-route", leg.pickup?.at, leg.dest?.at],
    queryFn: () => routeOnRoads(leg.pickup!.at, leg.dest!.at),
    enabled: !!leg.pickup && !!leg.dest,
    staleTime: Infinity,
  });

  const markers: MapMarker[] = [
    ...(leg.pickup ? [{ id: "pickup", kind: "pickup" as const, label: leg.pickup.name, ...leg.pickup.at }] : []),
    ...(leg.dest ? [{ id: "dest", kind: "destination" as const, label: leg.dest.name, ...leg.dest.at }] : []),
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Live tracking" description="Every delivery that has a vehicle, from pickup to drop-off." />

      <p className="flex items-start gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" />
        Vehicle positions appear here once drivers&rsquo; phones report to the tracking service. Until then the map shows each delivery&rsquo;s planned route.
      </p>

      {isLoading ? (
        <Skeleton className="h-[460px] rounded-lg" />
      ) : !order ? (
        <EmptyState icon={<Radio />} title="No active deliveries" description="Deliveries show up here once a vehicle is assigned." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="h-[420px] overflow-hidden rounded-lg border border-border shadow-xs lg:h-[520px]">
            <MapCanvas
              center={leg.dest?.at ?? VALLEY_CENTER}
              zoom={12}
              markers={markers}
              route={route.data?.geometry ?? null}
              showRoads={false}
              className="size-full"
            />
          </div>

          <div className="flex min-h-0 flex-col gap-3 lg:h-[520px]">
            <section className="rounded-lg border border-border bg-card p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold">{order.code}</span>
                <OrderStatusBadge status={order.status} />
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                {[
                  ["Cargo", `${order.productName}, ${formatNumber(order.quantity)} ${unitLabel(order.unit)}`],
                  ["Vehicle", order.assignedVehicle ? `${order.assignedVehicle.registration}, ${order.assignedVehicle.typeLabel.toLowerCase()}` : "Not assigned"],
                  ["Driver", order.driverName ?? "No driver"],
                  ["From", leg.pickup?.name ?? "Unknown pickup"],
                  ["To", leg.dest?.name ?? order.destinationDistrict],
                  ["Planned route", route.data ? `${formatDistanceKm(route.data.distanceKm)}, about ${formatDuration((route.data.distanceKm / AVG_KMH) * 60)}` : leg.pickup && leg.dest ? "Calculating…" : "Unknown"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              {route.data ? <p className="mt-3 text-[11px] text-muted-foreground">{route.data.source}</p> : null}
            </section>

            <h2 className="mt-1 text-sm font-semibold">Active deliveries <span className="font-normal text-muted-foreground">({active.length})</span></h2>
            <ul className="-mx-1 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto overscroll-contain px-1 pb-1 [scrollbar-width:thin]">
              {active.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    aria-pressed={o.id === order.id}
                    onClick={() => setPicked(o.id)}
                    className={cn(
                      "w-full rounded-lg border bg-card p-3 text-left text-sm transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring",
                      o.id === order.id ? "border-primary ring-1 ring-primary" : "border-border",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">{o.code}</span>
                      <OrderStatusBadge status={o.status} />
                    </span>
                    <span className="mt-1.5 block truncate font-medium">{o.productName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {o.assignedVehicle?.registration ?? "No vehicle"}, {o.driverName ?? "no driver"}, to {o.destinationDistrict}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
