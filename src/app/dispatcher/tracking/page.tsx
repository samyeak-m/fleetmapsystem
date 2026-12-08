"use client";
import * as React from "react";
import { Flag, Radio, Repeat, Truck, Warehouse } from "lucide-react";
import type { VehiclePosition } from "@/types";
import type { HaulDelivery } from "@/lib/api/haul-types";
import type { DeliveryLeg } from "@/lib/network/types";
import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { HaulBadge, NEPAL, km, planLine, roadsLayer, tonnes } from "@/features/haul/parts";
import { useOrders, useVehiclePositions } from "@/lib/api/hooks";
import { useHaulDeliveries, useHaulDelivery } from "@/lib/api/haul-hooks";
import { CATEGORY_SHORT_LABEL, DELIVERY_STATUS_LABEL } from "@/lib/network/constants";
import { LEG_STATUS_LABEL, isLegDone } from "@/lib/network/legs";
import { haulPicture } from "@/lib/tracking/haul-positions";
import { cn } from "@/lib/utils";
import { ACTIVE, Layout, LocationValue, Meter, Signal, Stat, ValleyTracking, useNow, vehicleMarker, type JourneyStep, type Row } from "@/features/tracking/valley-tracking";

function currentLeg(d: HaulDelivery): DeliveryLeg | undefined {
  const legs = [...d.legs].sort((a, b) => a.sequence_number - b.sequence_number);
  return legs.find((l) => l.sequence_number === d.current_leg_sequence) ?? legs.find((l) => !isLegDone(l)) ?? legs[0];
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
