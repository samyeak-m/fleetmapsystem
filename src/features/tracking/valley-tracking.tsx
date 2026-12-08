"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Flag, Truck, Warehouse } from "lucide-react";
import type { LatLng, Order, VehiclePosition } from "@/types";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { useAllRoads } from "@/features/haul/parts";
import { JOBS } from "@/features/driver/jobs";
import { useProducts, useSettings, useWarehouses } from "@/lib/api/hooks";
import { orderSite, useSources } from "@/features/delivery-estimate/use-sources";
import { sameItem } from "@/lib/logistics/source";
import { progressAlong, trackingState } from "@/lib/tracking/progress";
import { conditionsAlong } from "@/lib/logistics/route-roads";
import { formatDistanceKm, formatDuration, formatNumber, unitLabel } from "@/lib/formatting";
import { VALLEY_CENTER, routeOnRoads } from "@/mocks/geo";
import { cn } from "@/lib/utils";

export const ACTIVE: Order["status"][] = ["assigned", "ready_for_pickup", "picked_up", "in_transit"];
export const AVG_KMH = 24;
export const LIVE_NOTE = "Positions come from the driver’s phone. One older than 2 minutes shows as last seen, never as live.";

export type Stop = { name: string; at: LatLng };
export type Row = [string, React.ReactNode];

export function useNow(everyMs: number) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

export function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  return `${formatNumber(s / 3600, 1)} h ago`;
}

export function vehicleMarker(p: VehiclePosition | undefined, label: string, now: number, id = "vehicle"): MapMarker[] {
  if (!p) return [];
  const live = trackingState(p, now) === "live";
  return [{ id, kind: "vehicle", lat: p.lat, lng: p.lng, label: `${label}, ${live ? "live" : `last seen ${ago(p.at, now)}`}` }];
}

export function Signal({ p, now, code }: { p: VehiclePosition | undefined; now: number; code: string }) {
  const live = !!p && trackingState(p, now) === "live";
  if (p && p.deliveryId !== code) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <span aria-hidden className="size-1.5 rounded-full bg-muted-foreground/50" />
        On {p.deliveryId}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", live ? "text-success" : p ? "text-warning" : "text-muted-foreground")}>
      <span aria-hidden className={cn("size-1.5 rounded-full", live ? "bg-success motion-safe:animate-pulse" : p ? "bg-warning" : "bg-muted-foreground/50")} />
      {live ? "Live" : p ? `Last seen ${ago(p.at, now)}` : "No GPS"}
    </span>
  );
}

export function LocationValue({ p, now, code }: { p: VehiclePosition | undefined; now: number; code: string }) {
  if (!p) return <span className="text-muted-foreground">No location yet</span>;
  const live = trackingState(p, now) === "live";
  return (
    <span className={live ? "text-success" : "text-warning"}>
      {live ? `Live, updated ${ago(p.at, now)}` : `Last seen ${ago(p.at, now)}`}
      {p.deliveryId !== code ? `, on ${p.deliveryId}` : ""}
    </span>
  );
}

export function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("block h-1.5 overflow-hidden rounded-full bg-muted", className)}>
      <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </span>
  );
}

export function Stat({ label, children, meter }: { label: string; children: React.ReactNode; meter?: number }) {
  return (
    <div className="min-w-0 bg-card px-4 py-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{children}</dd>
      {meter != null ? <Meter value={meter} className="mt-1.5 h-1" /> : null}
    </div>
  );
}

export type JourneyStep = { id: string; icon: React.ReactNode; title: React.ReactNode; note?: React.ReactNode; tag?: React.ReactNode; state: "done" | "now" | "next" };

export function Journey({ steps }: { steps: JourneyStep[] }) {
  return (
    <ol className="mt-3">
      {steps.map((s, i) => (
        <li key={s.id} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 ? (
            <span aria-hidden className={cn("absolute bottom-0 left-[15px] top-8 w-0.5", s.state === "done" ? "bg-primary" : "bg-border")} />
          ) : null}
          <span
            className={cn(
              "relative grid size-8 shrink-0 place-items-center rounded-full border [&_svg]:size-4",
              s.state === "now"
                ? "border-primary bg-primary text-primary-foreground"
                : s.state === "done"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground",
            )}
          >
            {s.icon}
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={cn("text-sm font-medium", s.state === "next" && "text-muted-foreground")}>{s.title}</span>
              {s.tag ? <span className="ml-auto">{s.tag}</span> : null}
            </div>
            {s.note ? <p className="mt-0.5 text-xs text-muted-foreground">{s.note}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Layout({
  code,
  badge,
  title,
  subtitle,
  stats,
  map,
  steps,
  details,
  footnote,
}: {
  code: string;
  badge: React.ReactNode;
  title: string;
  subtitle: string;
  stats: React.ReactNode;
  map: React.ReactNode;
  steps: JourneyStep[];
  details: Row[];
  footnote?: string;
}) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs lg:flex lg:h-[calc(100dvh-10.5rem)] lg:flex-col">
        <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-4 py-2.5">
          <span className="font-mono text-sm font-semibold">{code}</span>
          {badge}
          <h2 className="min-w-0 truncate font-semibold">{title}</h2>
          <span className="min-w-0 truncate text-sm text-muted-foreground">{subtitle}</span>
        </header>
        <dl className="grid grid-cols-2 gap-px border-b border-border bg-border xl:grid-cols-4">
          {stats}
        </dl>
        <div className="h-[420px] lg:h-auto lg:min-h-[260px] lg:flex-1">{map}</div>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <h3 className="text-sm font-semibold">Journey</h3>
          <Journey steps={steps} />
        </section>
        <section className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <h3 className="text-sm font-semibold">Details</h3>
          <dl className="mt-3 space-y-2 text-sm">
            {details.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">{k}</dt>
                <dd className="min-w-0 text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <p className="text-xs text-muted-foreground">
        {LIVE_NOTE}
        {footnote ? ` ${footnote}.` : ""}
      </p>
    </div>
  );
}

export function ValleyTracking({ order, position, now, extra = [] }: { order: Order; position: VehiclePosition | undefined; now: number; extra?: Row[] }) {
  const { data: catalogue } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();
  const { data: settings } = useSettings();
  const allRoads = useAllRoads();

  // Exact stops when the driver app has them; otherwise the cheapest delivered warehouse and the district centre.
  const job = JOBS.find((j) => j.id === order.code);
  const site = orderSite(order);
  const listed = catalogue?.items.find((p) => sameItem(p, { name: order.productName, supplierName: order.supplierName }));
  const [source] = useSources([{ product: job ? undefined : listed, qty: order.quantity }], site, settings?.returnTripDefault ?? true);
  const product = source.loading ? undefined : (source.options[0]?.product ?? listed);
  const w = warehouses?.find((x) => x.id === product?.warehouseId);
  const pickup: Stop | null = job?.pickup ?? (w ? { name: w.name, at: { lat: w.lat, lng: w.lng } } : null);
  const dest: Stop | null = site ? { name: site.label, at: { lat: site.lat, lng: site.lng } } : null;

  const route = useQuery({
    queryKey: ["dispatch-route", pickup?.at, dest?.at],
    queryFn: () => routeOnRoads(pickup!.at, dest!.at),
    enabled: !!pickup && !!dest,
    staleTime: Infinity,
  });
  const roads = React.useMemo(() => (route.data ? conditionsAlong([route.data.geometry.coordinates], allRoads) : null), [route.data, allRoads]);

  const onThisJob = position?.deliveryId === order.code;
  const progress = position && onThisJob && route.data ? progressAlong(route.data.geometry.coordinates, position) : null;
  const truckName = `${order.assignedVehicle?.registration ?? "Truck"}, ${order.driverName ?? "no driver"}`;
  const started = order.status === "picked_up" || order.status === "in_transit";

  const markers: MapMarker[] = [
    ...(pickup ? [{ id: "pickup", kind: "pickup" as const, label: pickup.name, ...pickup.at }] : []),
    ...(dest ? [{ id: "dest", kind: "destination" as const, label: dest.name, ...dest.at }] : []),
    ...vehicleMarker(position, truckName, now),
  ];

  return (
    <Layout
      code={order.code}
      badge={<OrderStatusBadge status={order.status} />}
      title={`${order.productName}, ${formatNumber(order.quantity)} ${unitLabel(order.unit)}`}
      subtitle={`${pickup?.name ?? "Unknown pickup"} to ${dest?.name ?? order.destinationDistrict}`}
      stats={
        <>
          <Stat label="Location">
            <LocationValue p={position} now={now} code={order.code} />
          </Stat>
          <Stat label="Progress" meter={progress?.onRoute ? progress.percent : undefined}>
            {progress ? (
              progress.onRoute ? (
                `${progress.percent}%`
              ) : (
                <span className="text-warning">Off route by {formatDistanceKm(progress.offRouteM / 1000)}</span>
              )
            ) : (
              <span className="text-muted-foreground">{position && !onThisJob ? "Not started" : "Unknown"}</span>
            )}
          </Stat>
          <Stat label="Distance left">
            {progress?.onRoute ? formatDistanceKm(progress.remainingKm) : route.data ? `${formatDistanceKm(route.data.distanceKm)} planned` : "Unknown"}
          </Stat>
          <Stat label="Vehicle">
            <span className="block truncate">{order.assignedVehicle?.registration ?? "Not assigned"}</span>
          </Stat>
        </>
      }
      map={
        <div className="relative size-full">
          <MapCanvas center={dest?.at ?? VALLEY_CENTER} zoom={12} markers={markers} route={route.data?.geometry ?? null} roads={roads} roadsOnRoute className="size-full" />
          {!position ? (
            <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-graphite/90 px-3 py-1.5 text-xs font-medium text-white shadow-float">
              No GPS from the driver yet, so the truck is not on the map
            </span>
          ) : null}
        </div>
      }
      steps={[
        { id: "pickup", icon: <Warehouse />, title: pickup?.name ?? "Unknown pickup", note: "Loading point", state: started ? "done" : "now" },
        {
          id: "road",
          icon: <Truck />,
          title: truckName,
          note: progress?.onRoute ? `${progress.percent}% of the way, ${formatDistanceKm(progress.remainingKm)} to go` : started ? "On the road" : "Waiting to load",
          tag: <OrderStatusBadge status={order.status} />,
          state: started ? "now" : "next",
        },
        { id: "dest", icon: <Flag />, title: dest?.name ?? order.destinationDistrict, note: "Drop-off", state: "next" },
      ]}
      details={[
        ["Driver", order.driverName ?? "No driver"],
        ["Vehicle", order.assignedVehicle ? `${order.assignedVehicle.registration}, ${order.assignedVehicle.typeLabel.toLowerCase()}` : "Not assigned"],
        ["Supplier", order.supplierName],
        [
          "Planned route",
          route.data ? `${formatDistanceKm(route.data.distanceKm)}, about ${formatDuration((route.data.distanceKm / AVG_KMH) * 60)}` : pickup && dest ? "Calculating…" : "Unknown",
        ],
        ...extra,
      ]}
      footnote={route.data ? `Route from ${route.data.source}` : undefined}
    />
  );
}

