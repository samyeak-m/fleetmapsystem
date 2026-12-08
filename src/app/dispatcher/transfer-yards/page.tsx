"use client";
import * as React from "react";
import { ArrowLeft, Search, Truck, Warehouse } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { ROUTE_COLORS } from "@/components/maps/route-colors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { FilterChips } from "@/features/roads/road-reports";
import { NEPAL, km, roadsLayer } from "@/features/haul/parts";
import { AddYardDialog } from "@/features/haul/dialogs";
import { useNetwork } from "@/lib/api/haul-hooks";
import { formatNumber } from "@/lib/formatting";
import { CATEGORY_CODES, CATEGORY_SHORT_LABEL, CONDITION_LABEL } from "@/lib/network/constants";
import type { MapLocation, RoadCondition, RoadSegment, TransferPoint } from "@/lib/network/types";
import { cn } from "@/lib/utils";

type Filter = "all" | "crane" | "manual" | "heavy";

const DOT: Record<RoadCondition, string> = { good: "bg-success", caution: "bg-warning", difficult: "bg-destructive", blocked: "bg-foreground" };
const MATCH: Record<Filter, (y: TransferPoint) => boolean> = {
  all: () => true,
  crane: (y) => y.has_crane,
  manual: (y) => !y.has_crane,
  heavy: (y) => y.supported_categories.includes("T22"),
};
const flip = (g: [number, number][]) => g.map(([lat, lng]) => [lng, lat]);

const plural = (n: number, one: string) => `${formatNumber(n)} ${n === 1 ? one : `${one}s`}`;
const placeName = (p: MapLocation | undefined) => [p?.name, p?.district].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");

function SizeStrip({ y }: { y: TransferPoint }) {
  return (
    <span role="img" aria-label={`Takes ${sizeRange(y)}`} title={`Takes ${sizeRange(y)}`} className="inline-flex items-center gap-1 text-muted-foreground">
      <Truck className="size-3.5" aria-hidden />
      <span className="inline-flex overflow-hidden rounded-md border border-border" aria-hidden>
        {CATEGORY_CODES.map((c) => (
          <span key={c} className={cn("border-l border-border px-1.5 py-0.5 tabular-nums first:border-l-0", y.supported_categories.includes(c) ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground/40")}>
            {c.slice(1)}
          </span>
        ))}
      </span>
    </span>
  );
}

function sizeRange(y: TransferPoint) {
  const c = CATEGORY_CODES.filter((x) => y.supported_categories.includes(x));
  if (!c.length) return "No truck sizes";
  return c.length === 1 ? CATEGORY_SHORT_LABEL[c[0]] : `${CATEGORY_SHORT_LABEL[c[0]]} down to ${CATEGORY_SHORT_LABEL[c[c.length - 1]]}`;
}

export default function TransferYardsPage() {
  const { data, isLoading } = useNetwork();
  const [filter, setFilter] = React.useState<Filter>("all");
  const [q, setQ] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const places = React.useMemo(() => new Map((data?.locations ?? []).map((l) => [l.id, l])), [data]);
  const yards = React.useMemo(() => [...(data?.transfer_points ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [data]);
  const term = q.trim().toLowerCase();
  const shown = React.useMemo(
    () => yards.filter((y) => MATCH[filter](y) && (!term || [y.name, places.get(y.location_id)?.district ?? "", y.notes ?? ""].some((x) => x.toLowerCase().includes(term)))),
    [yards, filter, term, places],
  );
  const selected = yards.find((y) => y.id === selectedId) ?? null;
  const roadsHere = React.useMemo(
    () => (selected ? (data?.segments ?? []).filter((s) => s.from_location_id === selected.location_id || s.to_location_id === selected.location_id) : []),
    [data, selected],
  );

  const roads = React.useMemo(() => roadsLayer(data?.segments ?? []), [data]);
  const markers = React.useMemo<MapMarker[]>(
    () => shown.map((y) => ({ id: y.id, lat: y.latitude, lng: y.longitude, label: y.name, kind: "yard" })),
    [shown],
  );
  const route = React.useMemo<GeoJSON.MultiLineString | null>(
    () => (roadsHere.length ? { type: "MultiLineString", coordinates: roadsHere.map((s) => flip(s.geometry)) } : null),
    [roadsHere],
  );
  const focus = React.useMemo(() => (selected && !route ? { lat: selected.latitude, lng: selected.longitude, zoom: 10 } : null), [selected, route]);
  const count = (f: Filter) => yards.filter(MATCH[f]).length;
  const roadCount = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const s of data?.segments ?? []) for (const id of [s.from_location_id, s.to_location_id]) m.set(id, (m.get(id) ?? 0) + 1);
    return m;
  }, [data]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Transfer yards"
        badge={data ? <span className="text-sm text-muted-foreground">{formatNumber(yards.length)} yards</span> : undefined}
        action={<AddYardDialog />}
      />

      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:h-[calc(100dvh-10.5rem)] lg:min-h-[34rem] lg:flex-row">
        <aside className="order-2 flex min-h-0 flex-col border-border lg:order-1 lg:w-[25rem] lg:shrink-0 lg:border-r">
          {selected ? (
            <YardDetail y={selected} places={places} roads={roadsHere} onBack={() => setSelectedId(null)} />
          ) : (
            <>
              <div className="space-y-3 border-b border-border p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input className="h-9 pl-9" placeholder="Search yards or districts" aria-label="Search yards" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <FilterChips
                  label="Filter yards"
                  value={filter}
                  onChange={setFilter}
                  items={[
                    { key: "all", label: "All", count: count("all") },
                    { key: "crane", label: "Crane", count: count("crane"), dot: "bg-success" },
                    { key: "manual", label: "No crane", count: count("manual"), dot: "bg-muted-foreground/50" },
                    { key: "heavy", label: "Takes 22-wheel", count: count("heavy") },
                  ]}
                />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {isLoading ? (
                  <div className="space-y-2 p-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
                ) : shown.length ? (
                  <ul className="divide-y divide-border">
                    {shown.map((y) => (
                      <li key={y.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(y.id)}
                          className="block w-full px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                        >
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 text-sm font-medium leading-snug">{y.name}</span>
                            <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-muted-foreground">{y.operating_hours ?? "Hours not set"}</span>
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">{placeName(places.get(y.location_id))}</span>
                          <span className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                            <SizeStrip y={y} />
                            <span className={cn("rounded-md px-1.5 py-0.5", y.has_crane ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}>
                              {y.has_crane ? "Crane" : "No crane"}
                            </span>
                            {y.yard_area_sqm ? <span className="rounded-md bg-muted px-1.5 py-0.5 tabular-nums text-muted-foreground">{formatNumber(y.yard_area_sqm)} m²</span> : null}
                            <span className="rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground">{plural(roadCount.get(y.location_id) ?? 0, "road")}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState icon={<Warehouse />} title={term ? "No yard matches that search" : "No yard fits this filter"} className="m-3" />
                )}
              </div>
            </>
          )}
        </aside>

        <div className="order-1 h-80 min-w-0 lg:order-2 lg:h-auto lg:flex-1">
          <MapCanvas
            center={NEPAL.center}
            zoom={NEPAL.zoom}
            roads={roads}
            markers={markers}
            selected={selectedId}
            onMarkerClick={setSelectedId}
            route={route}
            routeLabel="Roads from this yard"
            focus={focus}
            fitMarkers={!selected}
            className="size-full"
          />
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

function YardDetail({ y, places, roads, onBack }: { y: TransferPoint; places: Map<string, MapLocation>; roads: RoadSegment[]; onBack: () => void }) {
  const place = places.get(y.location_id);
  const other = (s: RoadSegment) => places.get(s.from_location_id === y.location_id ? s.to_location_id : s.from_location_id)?.name ?? "Unknown place";
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border p-3">
        <Button variant="ghost" size="sm" className="-ml-2 h-8 text-muted-foreground" onClick={onBack}>
          <ArrowLeft />
          All yards
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-4">
        <div>
          <h3 className="font-semibold leading-snug">{y.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{placeName(place)}</p>
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">Truck sizes handled</p>
          <ul className="grid grid-cols-5 gap-1">
            {CATEGORY_CODES.map((c) => {
              const on = y.supported_categories.includes(c);
              return (
                <li
                  key={c}
                  className={cn("rounded-md border px-1 py-1.5 text-center text-xs", on ? "border-primary/40 bg-primary/10 font-medium text-primary" : "border-dashed border-border text-muted-foreground/70 line-through")}
                >
                  {CATEGORY_SHORT_LABEL[c]}
                </li>
              );
            })}
          </ul>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Fact label="Loading" value={y.has_crane ? "Crane on site" : "Hand or forklift"} />
          <Fact label="Yard area" value={y.yard_area_sqm ? `${formatNumber(y.yard_area_sqm)} m²` : "Not recorded"} />
          <Fact label="Hours" value={y.operating_hours ?? "Not recorded"} />
        </dl>

        {y.notes ? <p className="text-sm leading-relaxed">{y.notes}</p> : null}

        <div>
          <p className="mb-2 text-sm font-medium">
            Roads from here <span className="font-normal text-muted-foreground">{formatNumber(roads.length)}</span>
          </p>
          {roads.length ? (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {roads.map((s, i) => (
                <li key={s.id} className="flex items-start gap-2.5 px-3 py-2">
                  <span className="mt-2 h-1 w-4 shrink-0 rounded-full" style={{ background: ROUTE_COLORS[i % ROUTE_COLORS.length] }} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm">To {other(s)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {km(s.distance_km)}, up to {CATEGORY_SHORT_LABEL[s.max_vehicle_category]}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <span className={cn("size-2 rounded-full", DOT[s.road_condition])} />
                    {CONDITION_LABEL[s.road_condition]}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">No mapped road starts or ends at this yard.</p>
          )}
        </div>
      </div>
    </div>
  );
}
