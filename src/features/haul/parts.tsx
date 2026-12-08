"use client";
import * as React from "react";
import { ArrowDown, Factory, Flag, Repeat, TriangleAlert, Truck } from "lucide-react";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { useNetwork } from "@/lib/api/haul-hooks";
import { roadNetwork } from "@/mocks/geo";
import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatNPR, formatNumber } from "@/lib/formatting";
import { CATEGORY_SHORT_LABEL, CONDITION_LABEL } from "@/lib/network/constants";
import { COST_LINE_LABELS } from "@/lib/network/pricing-engine";
import type { RoadSegment, RoutePlan, TransferPoint } from "@/lib/network/types";

type Variant = React.ComponentProps<typeof StatusBadge>["variant"];

const TONE: Record<string, Variant> = {
  delivered: "success",
  completed: "success",
  converted: "success",
  accepted: "success",
  in_transit: "info",
  loading: "info",
  assigned: "info",
  quoted: "warning",
  route_planning: "warning",
  at_transfer_point: "warning",
  arrived: "warning",
  transferring: "warning",
  transferred: "warning",
  delayed: "destructive",
  declined: "muted",
  good: "success",
  caution: "warning",
  difficult: "destructive",
  blocked: "destructive",
};

export function HaulBadge({ status, label }: { status: string; label: Record<string, string> | string }) {
  return (
    <StatusBadge variant={TONE[status] ?? "secondary"}>
      {typeof label === "string" ? label : (label[status] ?? status)}
    </StatusBadge>
  );
}

export const tonnes = (kg: number) => `${formatNumber(kg / 1000, kg % 1000 ? 1 : 0)} t`;
export const hours = (h: number) => (h < 24 ? `${formatNumber(h, 1)} h` : `${formatNumber(h / 24, 1)} days`);
export const km = (n: number) => `${formatNumber(n, 0)} km`;

export function Metric({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="whitespace-nowrap font-mono text-sm font-medium">{value}</dd>
    </div>
  );
}

const flip = (pts: [number, number][]) => pts.map(([lat, lng]) => [lng, lat]);

export function roadsLayer(segments: RoadSegment[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: segments.map((s) => ({
      type: "Feature",
      properties: { name: s.name, condition: s.road_condition, toleranceM: s.geometry_source === "osm_routed" ? 300 : 3000 },
      geometry: { type: "LineString", coordinates: flip(s.geometry as [number, number][]) },
    })),
  };
}

/** Every road with a known condition: the valley streets plus the national network. */
export function useAllRoads(): GeoJSON.FeatureCollection {
  const { data: network } = useNetwork();
  return React.useMemo(
    () => ({ type: "FeatureCollection", features: [...roadNetwork.features, ...(network ? roadsLayer(network.segments).features : [])] }),
    [network],
  );
}

export function planLine(plan: RoutePlan | null | undefined): GeoJSON.LineString | null {
  if (!plan?.steps.length) return null;
  const pts = plan.steps.flatMap((s) => {
    const g = s.segment.geometry as [number, number][];
    return s.reversed ? [...g].reverse() : g;
  });
  return { type: "LineString", coordinates: flip(pts) };
}

export const NEPAL = { center: { lat: 28.1, lng: 84.4 }, zoom: 6.2 };

export function NetworkMap({
  segments,
  plan,
  yards = [],
  extra,
  selected,
  fitRoads,
  className,
}: {
  segments: RoadSegment[];
  plan?: RoutePlan | null;
  yards?: TransferPoint[];
  extra?: MapMarker[];
  /** A road to draw on top and frame, e.g. the row picked in a list beside the map. */
  selected?: RoadSegment | null;
  fitRoads?: boolean;
  className?: string;
}) {
  const roads = React.useMemo(() => roadsLayer(segments), [segments]);
  const route = React.useMemo<GeoJSON.LineString | null>(
    () => (selected ? { type: "LineString", coordinates: flip(selected.geometry as [number, number][]) } : planLine(plan)),
    [plan, selected],
  );
  const markers = React.useMemo<MapMarker[]>(() => {
    const out: MapMarker[] = yards.map((y) => ({ id: y.id, lat: y.latitude, lng: y.longitude, label: `Transfer yard: ${y.name}`, kind: "yard" }));
    if (plan?.from_location) out.push({ id: "from", lat: plan.from_location.latitude, lng: plan.from_location.longitude, label: plan.from_location.name, kind: "pickup" });
    if (plan?.to_location) out.push({ id: "to", lat: plan.to_location.latitude, lng: plan.to_location.longitude, label: plan.to_location.name, kind: "destination" });
    for (const t of plan?.transfers ?? []) out.push({ id: `t${t.after_leg_sequence}`, lat: t.latitude, lng: t.longitude, label: `Truck change: ${t.location_name}`, kind: "yard" });
    return extra ? [...out, ...extra] : out;
  }, [plan, yards, extra]);
  return (
    <div className={cn("overflow-hidden rounded-xl border border-border", className)}>
      <MapCanvas center={NEPAL.center} zoom={NEPAL.zoom} roads={roads} route={route} routeLabel={selected ? "Selected road" : undefined} markers={markers} fitRoads={fitRoads} className="size-full" />
    </div>
  );
}

const Down = () => (
  <li className="flex justify-center py-1 text-muted-foreground" aria-hidden>
    <ArrowDown className="size-3.5" />
  </li>
);

/** Factory, each truck leg, each truck change, then the site. */
export function TransportChain({ plan, activeLeg }: { plan: RoutePlan; activeLeg?: number | null }) {
  if (!plan.legs.length) return <p className="py-6 text-center text-sm text-muted-foreground">No truck chain can make this run.</p>;
  return (
    <ol className="text-sm">
      <li className="flex items-center gap-2.5 rounded-lg bg-sidebar px-3.5 py-3 text-sidebar-foreground">
        <Factory className="size-4" />
        <span className="font-medium">{plan.from_location?.name ?? "Source"}</span>
        <span className="ml-auto text-xs opacity-70">Loading point</span>
      </li>
      {plan.legs.map((leg) => {
        const t = plan.transfers.find((x) => x.after_leg_sequence === leg.sequence);
        return (
          <React.Fragment key={leg.sequence}>
            <Down />
            <li className={cn("rounded-lg border px-3.5 py-3", activeLeg === leg.sequence ? "border-primary bg-primary/5" : "border-border bg-card")}>
              <div className="flex flex-wrap items-center gap-2">
                <Truck className="size-4 text-muted-foreground" />
                <span className="font-medium">
                  Leg {leg.sequence}: {CATEGORY_SHORT_LABEL[leg.category_code]} truck
                </span>
                {leg.is_manual_vehicle ? <Badge variant="warning">Manual override</Badge> : null}
                <span className="ml-auto flex gap-1.5">
                  <HaulBadge status={leg.worst_condition} label={CONDITION_LABEL} />
                  <Badge variant="secondary">{leg.trips_required} trip{leg.trips_required === 1 ? "" : "s"}</Badge>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {leg.from_location_name} to {leg.to_location_name}
              </p>
              <dl className="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-2 border-t border-border pt-2.5">
                <Metric label="Distance" value={km(leg.distance_km)} />
                <Metric label="Cargo" value={tonnes(leg.cargo_weight_kg)} />
                <Metric label="Running time" value={hours(leg.estimated_hours)} />
                <Metric label="Leg cost" value={formatNPR(leg.cost?.total_npr)} />
              </dl>
              {leg.warnings.length ? (
                <p className="mt-2 flex gap-2 rounded-md bg-destructive/8 px-2.5 py-2 text-xs text-destructive">
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                  {leg.warnings.slice(0, 2).join(" ")}
                  {leg.warnings.length > 2 ? ` (${leg.warnings.length - 2} more)` : ""}
                </p>
              ) : null}
            </li>
            {t ? (
              <>
                <Down />
                <li className={cn("rounded-lg border px-3.5 py-3", t.needs_manual_review ? "border-destructive/40 bg-destructive/5" : "border-border bg-muted/50")}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Repeat className="size-4 text-muted-foreground" />
                    <span className="font-medium">Truck change at {t.location_name}</span>
                    <span className="ml-auto flex gap-1.5">
                      {t.is_manual_override ? <Badge variant="warning">Set by operator</Badge> : null}
                      {t.needs_manual_review ? <Badge variant="destructive">Needs manual review</Badge> : null}
                      <Badge variant="secondary">{hours(t.handling_hours)} handling</Badge>
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t.transfer_point_name ?? "No recorded transfer yard"}: {CATEGORY_SHORT_LABEL[t.from_category]} to {CATEGORY_SHORT_LABEL[t.to_category]}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed">{t.reason}</p>
                </li>
              </>
            ) : null}
          </React.Fragment>
        );
      })}
      <Down />
      <li className="flex items-center gap-2.5 rounded-lg bg-primary px-3.5 py-3 text-primary-foreground">
        <Flag className="size-4" />
        <span className="font-medium">{plan.to_location?.name ?? "Destination"}</span>
        <span className="ml-auto text-xs opacity-80">Site delivery</span>
      </li>
    </ol>
  );
}

export function PlanCost({ plan }: { plan: RoutePlan }) {
  const c = plan.cost;
  if (!c) return <p className="text-sm text-muted-foreground">No price: the run isn&apos;t feasible.</p>;
  const row = (label: string, amount: number, strong = false) => (
    <div key={label} className={cn("flex items-baseline justify-between gap-4 py-1.5", strong && "border-t border-border pt-2.5 font-semibold")}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className="shrink-0 whitespace-nowrap font-mono">{formatNPR(amount)}</span>
    </div>
  );
  return (
    <div className="text-sm">
      {c.lines.map((l) => row(COST_LINE_LABELS[l.key] ?? l.label, l.amount_npr))}
      {row("Miscellaneous", c.misc_npr)}
      {row("Cost to run", c.cost_subtotal_npr, true)}
      {row(`Margin (${c.margin_percent}%)`, c.margin_npr)}
      {row("Price to quote", c.final_price_npr, true)}
      <p className="mt-2 text-xs text-muted-foreground">
        {formatNPR(c.price_per_tonne_npr)} per tonne, {formatNPR(c.cost_per_km_npr)} per km.
      </p>
    </div>
  );
}
