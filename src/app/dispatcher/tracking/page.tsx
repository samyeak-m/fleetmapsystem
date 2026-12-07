"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Flag, Radio, Repeat, Truck, Warehouse } from "lucide-react";
import type { LatLng, Order, VehiclePosition } from "@/types";
import type { HaulDelivery } from "@/lib/api/haul-types";
import type { DeliveryLeg } from "@/lib/network/types";
import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { HaulBadge, NEPAL, km, planLine, roadsLayer, tonnes, useAllRoads } from "@/features/haul/parts";
import { JOBS } from "@/features/driver/jobs";
import { useOrders, useProducts, useVehiclePositions, useWarehouses } from "@/lib/api/hooks";
import { useHaulDeliveries, useHaulDelivery } from "@/lib/api/haul-hooks";
import { CATEGORY_SHORT_LABEL, DELIVERY_STATUS_LABEL } from "@/lib/network/constants";
import { LEG_STATUS_LABEL, isLegDone } from "@/lib/network/legs";
import { progressAlong, trackingState } from "@/lib/tracking/progress";
import { haulPicture } from "@/lib/tracking/haul-positions";
import { conditionsAlong } from "@/lib/logistics/route-roads";
import { formatDistanceKm, formatDuration, formatNumber, unitLabel } from "@/lib/formatting";
import { DISTRICT_CENTRES, VALLEY_CENTER, routeOnRoads } from "@/mocks/geo";
import { cn } from "@/lib/utils";

const ACTIVE: Order["status"][] = ["assigned", "ready_for_pickup", "picked_up", "in_transit"];
const AVG_KMH = 24;
const LIVE_NOTE = "Positions come from the driver’s phone. One older than 2 minutes shows as last seen, never as live.";

type Stop = { name: string; at: LatLng };
type Row = [string, React.ReactNode];

function useNow(everyMs: number) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  return `${formatNumber(s / 3600, 1)} h ago`;
}

function vehicleMarker(p: VehiclePosition | undefined, label: string, now: number, id = "vehicle"): MapMarker[] {
  if (!p) return [];
  const live = trackingState(p, now) === "live";
  return [{ id, kind: "vehicle", lat: p.lat, lng: p.lng, label: `${label}, ${live ? "live" : `last seen ${ago(p.at, now)}`}` }];
}

function currentLeg(d: HaulDelivery): DeliveryLeg | undefined {
  const legs = [...d.legs].sort((a, b) => a.sequence_number - b.sequence_number);
  return legs.find((l) => l.sequence_number === d.current_leg_sequence) ?? legs.find((l) => !isLegDone(l)) ?? legs[0];
}

function Signal({ p, now, code }: { p: VehiclePosition | undefined; now: number; code: string }) {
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

function LocationValue({ p, now, code }: { p: VehiclePosition | undefined; now: number; code: string }) {
  if (!p) return <span className="text-muted-foreground">No location yet</span>;
  const live = trackingState(p, now) === "live";
  return (
    <span className={live ? "text-success" : "text-warning"}>
      {live ? `Live, updated ${ago(p.at, now)}` : `Last seen ${ago(p.at, now)}`}
      {p.deliveryId !== code ? `, on ${p.deliveryId}` : ""}
    </span>
  );
}

export default function DispatcherTrackingPage() {
  const { data: orders, isLoading } = useOrders();
  const hauls = useHaulDeliveries();
  const { data: positions } = useVehiclePositions();
  const now = useNow(10_000);
  const [picked, setPicked] = React.useState<string>();

  const valley = (orders ?? []).filter((o) => ACTIVE.includes(o.status));
  const longHaul = (hauls.data ?? []).filter((d) => d.status !== "delivered");
  const keys = [...valley.map((o) => `o:${o.id}`), ...longHaul.map((d) => `h:${d.id}`)];
  const key = picked && keys.includes(picked) ? picked : keys[0];
  const order = valley.find((o) => `o:${o.id}` === key);
  const shipment = longHaul.find((d) => `h:${d.id}` === key);
  const byVehicle = new Map((positions ?? []).map((p) => [p.vehicleId, p]));

  return (
    <div className="space-y-4">
      <PageHeader title="Live tracking" badge={keys.length ? <span className="text-sm text-muted-foreground">{keys.length} active</span> : undefined} />

      {isLoading || hauls.isLoading ? (
        <Skeleton className="h-[560px] rounded-lg" />
      ) : !key ? (
        <EmptyState icon={<Radio />} title="No active deliveries" description="Deliveries show up here once a vehicle is assigned." />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav
            aria-label="Active deliveries"
            className="max-h-72 overflow-y-auto overscroll-contain rounded-lg border border-border bg-card p-2 shadow-xs [scrollbar-width:none] lg:sticky lg:top-20 lg:h-[calc(100dvh-10.5rem)] lg:max-h-none [&::-webkit-scrollbar]:hidden"
          >
            <div>
              <ListGroup title="Valley" count={valley.length}>
                {valley.map((o) => (
                  <ListItem
                    key={o.id}
                    active={key === `o:${o.id}`}
                    onClick={() => setPicked(`o:${o.id}`)}
                    code={o.code}
                    badge={<OrderStatusBadge status={o.status} />}
                    title={o.productName}
                    meta={`${o.assignedVehicle?.registration ?? "No vehicle"}, to ${o.destinationDistrict}`}
                    signal={<Signal p={o.assignedVehicle ? byVehicle.get(o.assignedVehicle.id) : undefined} now={now} code={o.code} />}
                  />
                ))}
              </ListGroup>
              <ListGroup title="Long haul" count={longHaul.length}>
                {longHaul.map((d) => {
                  const leg = currentLeg(d);
                  return (
                    <ListItem
                      key={d.id}
                      active={key === `h:${d.id}`}
                      onClick={() => setPicked(`h:${d.id}`)}
                      code={d.delivery_number}
                      badge={<HaulBadge status={d.status} label={DELIVERY_STATUS_LABEL} />}
                      title={d.project_name}
                      meta={`Truck ${leg?.sequence_number ?? 1} of ${d.legs.length}, to ${d.legs.at(-1)?.end_location_name ?? "site"}`}
                      signal={<Signal p={leg?.vehicle_id ? byVehicle.get(leg.vehicle_id) : undefined} now={now} code={d.delivery_number} />}
                      percent={d.progress_percent}
                    />
                  );
                })}
              </ListGroup>
            </div>
          </nav>

          <div className="min-w-0">
            {order ? (
              <ValleyTracking key={order.id} order={order} position={order.assignedVehicle ? byVehicle.get(order.assignedVehicle.id) : undefined} now={now} />
            ) : shipment ? (
              <HaulTracking key={shipment.id} delivery={shipment} positions={byVehicle} now={now} />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

function ListGroup({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (!count) return null;
  return (
    <section className="mb-1.5 last:mb-0">
      <h3 className="px-2.5 pb-1 pt-1 text-xs font-medium text-muted-foreground">
        {title} ({count})
      </h3>
      <ul className="space-y-0.5">{children}</ul>
    </section>
  );
}

function ListItem({
  active,
  onClick,
  code,
  badge,
  title,
  meta,
  signal,
  percent,
}: {
  active: boolean;
  onClick: () => void;
  code: string;
  badge: React.ReactNode;
  title: string;
  meta: string;
  signal: React.ReactNode;
  percent?: number;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "w-full rounded-md border px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
          active ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/60",
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold">{code}</span>
          {badge}
        </span>
        <span className="mt-0.5 block truncate font-medium">{title}</span>
        <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          {signal}
          <span className="min-w-0 flex-1 truncate">{meta}</span>
          {percent != null ? <span className="shrink-0 tabular-nums">{percent}%</span> : null}
        </span>
        {percent != null ? <Meter value={percent} className="mt-1.5 h-1" /> : null}
      </button>
    </li>
  );
}

function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("block h-1.5 overflow-hidden rounded-full bg-muted", className)}>
      <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </span>
  );
}

function Stat({ label, children, meter }: { label: string; children: React.ReactNode; meter?: number }) {
  return (
    <div className="min-w-0 bg-card px-4 py-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{children}</dd>
      {meter != null ? <Meter value={meter} className="mt-1.5 h-1" /> : null}
    </div>
  );
}

type JourneyStep = { id: string; icon: React.ReactNode; title: React.ReactNode; note?: React.ReactNode; tag?: React.ReactNode; state: "done" | "now" | "next" };

function Journey({ steps }: { steps: JourneyStep[] }) {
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

function Layout({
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

function ValleyTracking({ order, position, now }: { order: Order; position: VehiclePosition | undefined; now: number }) {
  const { data: catalogue } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();
  const allRoads = useAllRoads();

  // Exact stops when the driver app has them; otherwise the product's warehouse and the district centre.
  const job = JOBS.find((j) => j.id === order.code);
  const product = catalogue?.items.find((p) => p.name === order.productName && p.supplierName === order.supplierName);
  const w = warehouses?.find((x) => x.id === product?.warehouseId);
  const centre = DISTRICT_CENTRES[order.destinationDistrict];
  const pickup: Stop | null = job?.pickup ?? (w ? { name: w.name, at: { lat: w.lat, lng: w.lng } } : null);
  const dest: Stop | null = job?.dest ?? (centre ? { name: `${order.destinationDistrict} (district centre)`, at: centre } : null);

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
      ]}
      footnote={route.data ? `Route from ${route.data.source}` : undefined}
    />
  );
}

function HaulTracking({ delivery, positions, now }: { delivery: HaulDelivery; positions: Map<string, VehiclePosition>; now: number }) {
  const { data: detail } = useHaulDelivery(delivery.id);
  const legs = [...delivery.legs].sort((a, b) => a.sequence_number - b.sequence_number);
  const current = currentLeg(delivery);
  const plan = delivery.route_plan;
  const reg = (leg: DeliveryLeg) => (leg.vehicle_id && detail?.vehicles[leg.vehicle_id]?.registration_number) || `Truck ${leg.sequence_number}`;
  const vehicle = current?.vehicle_id ? detail?.vehicles[current.vehicle_id] : undefined;
  const truckName = vehicle ? `${vehicle.registration_number}, ${vehicle.driver_name ?? "no driver"}` : "No truck assigned";
  const gps = current?.vehicle_id ? positions.get(current.vehicle_id) : undefined;
  const { truck, next, exchange } = plan ? haulPicture(plan, legs, current, positions, now) : { truck: null, next: null, exchange: null };

  const route = React.useMemo(() => planLine(plan), [plan]);
  const roads = React.useMemo(() => (plan ? roadsLayer(plan.steps.map((s) => s.segment)) : null), [plan]);

  const markers: MapMarker[] = [];
  if (plan?.from_location) markers.push({ id: "from", kind: "pickup", lat: plan.from_location.latitude, lng: plan.from_location.longitude, label: plan.from_location.name });
  if (plan?.to_location) markers.push({ id: "to", kind: "destination", lat: plan.to_location.latitude, lng: plan.to_location.longitude, label: plan.to_location.name });
  for (const t of plan?.transfers ?? []) {
    if (t.location_name === exchange?.name) continue;
    markers.push({ id: `t${t.after_leg_sequence}`, kind: "yard", lat: t.latitude, lng: t.longitude, label: `Truck change: ${t.location_name}` });
  }
  if (exchange) {
    markers.push({
      id: "exchange",
      kind: "exchange",
      lat: exchange.lat,
      lng: exchange.lng,
      label: `${exchange.state === "now" ? "Truck change now" : "Next truck change"} at ${exchange.name}: ${reg(exchange.from)} to ${reg(exchange.to)}`,
    });
  }
  if (truck && (truck.source === "gps" || !(exchange?.state === "now" && truck.source === "status"))) {
    if (truck.source === "gps") markers.push(...vehicleMarker(gps, truckName, now));
    else markers.push({ id: "vehicle", kind: "vehicle_estimated", lat: truck.lat, lng: truck.lng, label: `${truckName}: ${truck.note}, no GPS` });
  }
  if (next?.source === "gps" && next.leg.vehicle_id) markers.push(...vehicleMarker(positions.get(next.leg.vehicle_id), `Next truck ${reg(next.leg)}`, now, "next-vehicle"));

  const steps: JourneyStep[] = [
    { id: "from", icon: <Warehouse />, title: plan?.from_location?.name ?? legs[0]?.start_location_name ?? "Source", note: "Loading point", state: "done" },
  ];
  legs.forEach((leg, i) => {
    const v = leg.vehicle_id ? detail?.vehicles[leg.vehicle_id] : undefined;
    const isNow = leg === current;
    steps.push({
      id: leg.id,
      icon: <Truck />,
      title: `Truck ${leg.sequence_number}: ${v ? v.registration_number : leg.vehicle_id ? "Loading…" : "Released"}`,
      note: (
        <>
          {CATEGORY_SHORT_LABEL[leg.category_code]} truck{v?.driver_name ? `, ${v.driver_name}` : ""}. {leg.start_location_name} to {leg.end_location_name}, {km(leg.distance_km)}
          {isNow && truck ? <span className={truck.overdue ? "text-warning" : "text-foreground"}>. {truck.source === "gps" ? "Phone location on the map" : truck.note}</span> : null}
        </>
      ),
      tag: <HaulBadge status={leg.status} label={LEG_STATUS_LABEL} />,
      state: isLegDone(leg) ? "done" : isNow ? "now" : "next",
    });
    const following = legs[i + 1];
    if (!following) return;
    const due = exchange?.from === leg;
    steps.push({
      id: `change-${leg.id}`,
      icon: <Repeat />,
      title: `Truck change at ${leg.transfer_point_name ?? leg.end_location_name}`,
      note: `${reg(leg)} to ${reg(following)}`,
      tag: due ? (
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", exchange.state === "now" ? "bg-warning/15 text-warning" : "bg-info/12 text-info")}>
          {exchange.state === "now" ? "Now" : "Next"}
        </span>
      ) : undefined,
      state: isLegDone(leg) ? "done" : due && exchange.state === "now" ? "now" : "next",
    });
  });
  steps.push({ id: "to", icon: <Flag />, title: plan?.to_location?.name ?? legs.at(-1)?.end_location_name ?? "Site", note: "Site delivery", state: "next" });

  return (
    <Layout
      code={delivery.delivery_number}
      badge={<HaulBadge status={delivery.status} label={DELIVERY_STATUS_LABEL} />}
      title={delivery.project_name}
      subtitle={`${delivery.customer_name}, ${tonnes(delivery.total_weight_kg)}`}
      stats={
        <>
          <Stat label="Location">
            {gps ? (
              <LocationValue p={gps} now={now} code={delivery.delivery_number} />
            ) : truck ? (
              <span className={truck.overdue ? "text-warning" : "text-muted-foreground"}>{truck.note}, no GPS</span>
            ) : (
              <span className="text-muted-foreground">Unknown</span>
            )}
          </Stat>
          <Stat label="Progress" meter={delivery.progress_percent}>
            {delivery.progress_percent}% of the run
          </Stat>
          <Stat label="Current truck">{current ? `Truck ${current.sequence_number} of ${legs.length}` : "None"}</Stat>
          <Stat label="Truck change">
            {exchange ? <span className={exchange.state === "now" ? "text-warning" : undefined}>{`${exchange.state === "now" ? "Now" : "Next"} at ${exchange.name}`}</span> : "None left"}
          </Stat>
        </>
      }
      map={<MapCanvas center={NEPAL.center} zoom={NEPAL.zoom} markers={markers} route={route} roads={roads} roadsOnRoute className="size-full" />}
      steps={steps}
      details={[
        ["Vehicle", truckName],
        ["This leg", current ? `${current.start_location_name} to ${current.end_location_name}` : "Unknown"],
        ...(exchange ? ([["Truck change", `${reg(exchange.from)} to ${reg(exchange.to)}`]] as Row[]) : []),
        ...(next
          ? ([
              [
                "Next truck",
                next.source === "gps" && next.leg.vehicle_id ? (
                  <LocationValue key="next" p={positions.get(next.leg.vehicle_id)} now={now} code={delivery.delivery_number} />
                ) : (
                  <span key="next" className="text-muted-foreground">{next.note}, no GPS</span>
                ),
              ],
            ] as Row[])
          : []),
      ]}
    />
  );
}
