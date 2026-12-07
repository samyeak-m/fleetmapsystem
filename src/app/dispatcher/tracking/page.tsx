"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, Info, Radio, Repeat } from "lucide-react";
import type { LatLng, Order, VehiclePosition } from "@/types";
import type { HaulDelivery } from "@/lib/api/haul-types";
import type { DeliveryLeg } from "@/lib/network/types";
import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { HaulBadge, NetworkMap, km, tonnes } from "@/features/haul/parts";
import { JOBS } from "@/features/driver/jobs";
import { useOrders, useProducts, useVehiclePositions, useWarehouses } from "@/lib/api/hooks";
import { useHaulDeliveries, useHaulDelivery, useNetwork } from "@/lib/api/haul-hooks";
import { CATEGORY_SHORT_LABEL, DELIVERY_STATUS_LABEL } from "@/lib/network/constants";
import { LEG_STATUS_LABEL, isLegDone } from "@/lib/network/legs";
import { progressAlong, trackingState } from "@/lib/tracking/progress";
import { haulPicture } from "@/lib/tracking/haul-positions";
import { formatDistanceKm, formatDuration, formatNumber, unitLabel } from "@/lib/formatting";
import { DISTRICT_CENTRES, VALLEY_CENTER, routeOnRoads } from "@/mocks/geo";
import { cn } from "@/lib/utils";

const ACTIVE: Order["status"][] = ["assigned", "ready_for_pickup", "picked_up", "in_transit"];
const AVG_KMH = 24;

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

function vehicleMarker(p: VehiclePosition | undefined, label: string, now: number): MapMarker[] {
  if (!p) return [];
  const live = trackingState(p, now) === "live";
  return [{ id: "vehicle", kind: "vehicle", lat: p.lat, lng: p.lng, label: `${label}, ${live ? "live" : `last seen ${ago(p.at, now)}`}` }];
}

function LocationValue({ p, now, code }: { p: VehiclePosition | undefined; now: number; code: string }) {
  if (!p) return <span className="text-muted-foreground">No location yet</span>;
  const live = trackingState(p, now) === "live";
  return (
    <span className={cn("inline-flex items-center gap-1.5", live ? "text-success" : "text-warning")}>
      <span aria-hidden className={cn("size-1.5 rounded-full", live ? "bg-success motion-safe:animate-pulse" : "bg-warning")} />
      {live ? `Live, updated ${ago(p.at, now)}` : `Last seen ${ago(p.at, now)}`}
      {p.deliveryId !== code ? `, on ${p.deliveryId}` : ""}
    </span>
  );
}

function Details({ code, badge, rows, footer }: { code: string; badge: React.ReactNode; rows: Row[]; footer?: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-sm font-semibold">{code}</span>
        {badge}
      </div>
      <dl className="mt-3 space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {footer}
    </section>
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

  const list = (
    <>
      <h2 className="mt-1 text-sm font-semibold">
        Active deliveries <span className="font-normal text-muted-foreground">({keys.length})</span>
      </h2>
      <ul className="-mx-1 grid max-h-[30rem] content-start gap-2 overflow-y-auto overflow-x-hidden overscroll-contain px-1 pb-1 [scrollbar-width:thin]">
        {valley.map((o) => (
          <ListItem
            key={o.id}
            active={key === `o:${o.id}`}
            onClick={() => setPicked(`o:${o.id}`)}
            code={o.code}
            badge={<OrderStatusBadge status={o.status} />}
            title={o.productName}
          >
            {o.assignedVehicle?.registration ?? "No vehicle"}, {o.driverName ?? "no driver"}, to {o.destinationDistrict}
          </ListItem>
        ))}
        {longHaul.map((d) => (
          <ListItem
            key={d.id}
            active={key === `h:${d.id}`}
            onClick={() => setPicked(`h:${d.id}`)}
            code={d.delivery_number}
            badge={<HaulBadge status={d.status} label={DELIVERY_STATUS_LABEL} />}
            title={d.project_name}
          >
            {d.legs.length} trucks, {d.legs.length - 1} truck change{d.legs.length === 2 ? "" : "s"}, to {d.legs.at(-1)?.end_location_name}
          </ListItem>
        ))}
      </ul>
    </>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Live tracking" description="Every delivery that has a vehicle, from pickup to drop-off." />

      <p className="flex items-start gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" />
        Truck positions come from the driver&rsquo;s phone while they are on a delivery. A position older than 2 minutes shows as last seen, never as live.
      </p>

      {isLoading || hauls.isLoading ? (
        <Skeleton className="h-[460px] rounded-lg" />
      ) : !key ? (
        <EmptyState icon={<Radio />} title="No active deliveries" description="Deliveries show up here once a vehicle is assigned." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          {order ? (
            <ValleyTracking order={order} position={order.assignedVehicle ? byVehicle.get(order.assignedVehicle.id) : undefined} now={now} list={list} />
          ) : shipment ? (
            <HaulTracking delivery={shipment} positions={byVehicle} now={now} list={list} />
          ) : null}
        </div>
      )}
    </div>
  );
}

function ListItem({
  active,
  onClick,
  code,
  badge,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  code: string;
  badge: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "w-full rounded-lg border bg-card p-3 text-left text-sm transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring",
          active ? "border-primary ring-1 ring-primary" : "border-border",
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold">{code}</span>
          {badge}
        </span>
        <span className="mt-1.5 block truncate font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{children}</span>
      </button>
    </li>
  );
}

function Side({ details, list }: { details: React.ReactNode; list: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {details}
      {list}
    </div>
  );
}

function ValleyTracking({ order, position, now, list }: { order: Order; position: VehiclePosition | undefined; now: number; list: React.ReactNode }) {
  const { data: catalogue } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();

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

  const onThisJob = position?.deliveryId === order.code;
  const progress = position && onThisJob && route.data ? progressAlong(route.data.geometry.coordinates, position) : null;

  const markers: MapMarker[] = [
    ...(pickup ? [{ id: "pickup", kind: "pickup" as const, label: pickup.name, ...pickup.at }] : []),
    ...(dest ? [{ id: "dest", kind: "destination" as const, label: dest.name, ...dest.at }] : []),
    ...vehicleMarker(position, `${order.assignedVehicle?.registration ?? "Truck"}, ${order.driverName ?? "no driver"}`, now),
  ];

  return (
    <>
      <div className="h-[420px] overflow-hidden rounded-lg border border-border shadow-xs lg:h-[520px]">
        <MapCanvas center={dest?.at ?? VALLEY_CENTER} zoom={12} markers={markers} route={route.data?.geometry ?? null} showRoads={false} className="size-full" />
      </div>
      <Side
        list={list}
        details={
          <Details
            code={order.code}
            badge={<OrderStatusBadge status={order.status} />}
            rows={[
              ["Cargo", `${order.productName}, ${formatNumber(order.quantity)} ${unitLabel(order.unit)}`],
              ["Vehicle", order.assignedVehicle ? `${order.assignedVehicle.registration}, ${order.assignedVehicle.typeLabel.toLowerCase()}` : "Not assigned"],
              ["Driver", order.driverName ?? "No driver"],
              ["From", pickup?.name ?? "Unknown pickup"],
              ["To", dest?.name ?? order.destinationDistrict],
              [
                "Planned route",
                route.data
                  ? `${formatDistanceKm(route.data.distanceKm)}, about ${formatDuration((route.data.distanceKm / AVG_KMH) * 60)}`
                  : pickup && dest
                    ? "Calculating…"
                    : "Unknown",
              ],
              ["Location", <LocationValue key="location" p={position} now={now} code={order.code} />],
              [
                "Progress",
                progress ? (
                  progress.onRoute ? (
                    `${progress.percent}%, ${formatDistanceKm(progress.remainingKm)} to go`
                  ) : (
                    <span className="text-warning">Off the planned route by {formatDistanceKm(progress.offRouteM / 1000)}</span>
                  )
                ) : (
                  <span className="text-muted-foreground">{position && !onThisJob ? "Not started" : "Unknown"}</span>
                ),
              ],
            ]}
            footer={route.data ? <p className="mt-3 text-[11px] text-muted-foreground">{route.data.source}</p> : null}
          />
        }
      />
    </>
  );
}

function HaulTracking({ delivery, positions, now, list }: { delivery: HaulDelivery; positions: Map<string, VehiclePosition>; now: number; list: React.ReactNode }) {
  const { data: net } = useNetwork();
  const { data: detail } = useHaulDelivery(delivery.id);
  const legs = [...delivery.legs].sort((a, b) => a.sequence_number - b.sequence_number);
  const current =
    legs.find((l) => l.sequence_number === delivery.current_leg_sequence) ?? legs.find((l) => !isLegDone(l)) ?? legs[0];
  const reg = (leg: DeliveryLeg) => (leg.vehicle_id && detail?.vehicles[leg.vehicle_id]?.registration_number) || `Truck ${leg.sequence_number}`;
  const vehicle = current?.vehicle_id ? detail?.vehicles[current.vehicle_id] : undefined;
  const truckName = vehicle ? `${vehicle.registration_number}, ${vehicle.driver_name ?? "no driver"}` : "No truck assigned";
  const gps = current?.vehicle_id ? positions.get(current.vehicle_id) : undefined;
  const { truck, next, exchange } = delivery.route_plan
    ? haulPicture(delivery.route_plan, legs, current, positions, now)
    : { truck: null, next: null, exchange: null };

  const markers: MapMarker[] = [];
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
  if (next?.source === "gps" && next.leg.vehicle_id) {
    markers.push({ ...vehicleMarker(positions.get(next.leg.vehicle_id), `Next truck ${reg(next.leg)}`, now)[0], id: "next-vehicle" });
  }

  return (
    <>
      <div className="space-y-4">
        <NetworkMap segments={net?.segments ?? []} plan={delivery.route_plan} extra={markers} className="h-[420px] shadow-xs lg:h-[520px]" />
        <section className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <h3 className="text-sm font-semibold">Truck chain</h3>
          <ol className="mt-3 text-sm">
            {legs.map((leg, i) => {
              const v = leg.vehicle_id ? detail?.vehicles[leg.vehicle_id] : undefined;
              const following = legs[i + 1];
              const change = following ? (isLegDone(leg) ? "Done" : exchange?.from === leg ? (exchange.state === "now" ? "Now" : "Next") : null) : null;
              return (
                <React.Fragment key={leg.id}>
                  <li
                    className={cn(
                      "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2.5",
                      leg === current ? "border-primary bg-primary/5" : "border-border",
                    )}
                  >
                    <span className="font-medium">
                      Truck {leg.sequence_number}: {v ? v.registration_number : leg.vehicle_id ? "Loading…" : "Released"}
                    </span>
                    <span className="text-muted-foreground">
                      {CATEGORY_SHORT_LABEL[leg.category_code]} truck{v?.driver_name ? `, ${v.driver_name}` : ""}
                    </span>
                    <span className="ml-auto">
                      <HaulBadge status={leg.status} label={LEG_STATUS_LABEL} />
                    </span>
                    <span className="w-full text-xs text-muted-foreground">
                      {leg.start_location_name} to {leg.end_location_name}, {km(leg.distance_km)}
                      {leg === current && truck ? <span className={truck.overdue ? "text-warning" : "text-foreground"}>. {truck.source === "gps" ? "Phone location on the map" : truck.note}</span> : null}
                    </span>
                  </li>
                  {following ? (
                    <li
                      className={cn(
                        "flex flex-wrap items-center gap-2 py-1.5 pl-3 text-xs font-medium",
                        change === "Now" || change === "Next" ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      <ArrowDown className="size-3.5" />
                      <Repeat className="size-3.5 text-warning" />
                      Truck change at {leg.transfer_point_name ?? leg.end_location_name}: {reg(leg)} to {reg(following)}
                      {change ? (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px]",
                            change === "Now" ? "bg-warning/15 text-warning" : change === "Next" ? "bg-info/12 text-info" : "bg-muted text-muted-foreground",
                          )}
                        >
                          {change}
                        </span>
                      ) : null}
                    </li>
                  ) : null}
                </React.Fragment>
              );
            })}
          </ol>
        </section>
      </div>
      <Side
        list={list}
        details={
          <Details
            code={delivery.delivery_number}
            badge={<HaulBadge status={delivery.status} label={DELIVERY_STATUS_LABEL} />}
            rows={[
              ["Client", delivery.customer_name],
              ["Site", delivery.project_name],
              ["Cargo", tonnes(delivery.total_weight_kg)],
              ["Current truck", current ? `Truck ${current.sequence_number} of ${legs.length}` : "None"],
              ["Vehicle", truckName],
              ["This leg", current ? `${current.start_location_name} to ${current.end_location_name}` : "Unknown"],
              [
                "Location",
                gps ? (
                  <LocationValue key="location" p={gps} now={now} code={delivery.delivery_number} />
                ) : truck ? (
                  <span key="location" className={truck.overdue ? "text-warning" : "text-muted-foreground"}>{truck.note}, no GPS</span>
                ) : (
                  <span key="location" className="text-muted-foreground">Unknown</span>
                ),
              ],
              [
                "Truck change",
                exchange
                  ? `${exchange.state === "now" ? "Now" : "Next"} at ${exchange.name}: ${reg(exchange.from)} to ${reg(exchange.to)}`
                  : "None left",
              ],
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
              ["Progress", `${delivery.progress_percent}% of the run`],
            ]}
          />
        }
      />
    </>
  );
}
