"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Route, Search, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { ReportRoadDialog } from "@/features/create/create-dialogs";
import { FilterChips, RoadReports } from "@/features/roads/road-reports";
import { useRoadConditions } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth/context";
import { HaulBadge, NetworkMap, km } from "@/features/haul/parts";
import { AddRoadDialog, BlockRoadDialog, ReopenRoadDialog } from "@/features/haul/dialogs";
import { useNetwork } from "@/lib/api/haul-hooks";
import { formatDate, formatNumber } from "@/lib/formatting";
import { CATEGORY_SHORT_LABEL, CONDITION_LABEL, CONDITION_ORDER, DEMO_DATA_NOTE, PASSABILITY_LABEL, hazardLabel } from "@/lib/network/constants";
import type { MapLocation, RoadCondition, RoadSegment } from "@/lib/network/types";
import { cn } from "@/lib/utils";

const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;
const DOT: Record<RoadCondition, string> = { good: "bg-success", caution: "bg-warning", difficult: "bg-destructive", blocked: "bg-foreground" };
const SOURCE: Record<RoadSegment["data_source"], string> = { demo_seed: "Demo data", field_survey: "Field survey", call_center: "Phone report" };

type Tab = "network" | "reports";

export default function AreaCoveredPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-[600px] rounded-xl" />}>
      <AreaCovered />
    </React.Suspense>
  );
}

function AreaCovered() {
  const { data, isLoading } = useNetwork();
  const reports = useRoadConditions();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const tab: Tab = useSearchParams().get("tab") === "reports" ? "reports" : "network";
  const [filter, setFilter] = React.useState<RoadCondition | "all">("all");
  const [q, setQ] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const segments = React.useMemo(() => data?.segments ?? [], [data]);
  const term = q.trim().toLowerCase();
  const shown = React.useMemo(
    () =>
      segments
        .filter((s) => (filter === "all" || s.road_condition === filter) && (!term || [s.name, s.highway_ref, ...s.hazards.map(hazardLabel)].some((x) => x?.toLowerCase().includes(term))))
        .sort((a, b) => CONDITION_ORDER.indexOf(b.road_condition) - CONDITION_ORDER.indexOf(a.road_condition) || a.name.localeCompare(b.name)),
    [segments, filter, term],
  );
  const selected = segments.find((s) => s.id === selectedId) ?? null;
  const places = React.useMemo(() => new Map((data?.locations ?? []).map((l) => [l.id, l])), [data]);
  const totalKm = segments.reduce((t, s) => t + s.distance_km, 0);
  const counts = CONDITION_ORDER.map((c) => ({ c, n: segments.filter((s) => s.road_condition === c).length }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Area covered"
        badge={data ? <span className="text-sm text-muted-foreground">{plural(segments.length, "road")}, {km(totalKm)}, {plural(data.locations.length, "place")}</span> : undefined}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <CountTabs
              label="Roads view"
              value={tab}
              onChange={(t: Tab) => router.replace(t === "reports" ? `${pathname}?tab=reports` : pathname, { scroll: false })}
              tabs={[
                { key: "network", label: "Network", count: segments.length },
                { key: "reports", label: "Reports", count: reports.data?.length ?? 0 },
              ]}
            />
            {tab === "reports" ? <ReportRoadDialog reporter={user?.name ?? "Operations desk"} /> : <AddRoadDialog />}
          </div>
        }
      />

      {tab === "reports" ? (
        <RoadReports reports={reports.data ?? []} isLoading={reports.isLoading} />
      ) : (

      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:h-[calc(100dvh-10.5rem)] lg:min-h-[34rem] lg:flex-row">
        <aside className="order-2 flex min-h-0 flex-col border-border lg:order-1 lg:w-[25rem] lg:shrink-0 lg:border-r">
          {selected ? (
            <RoadDetail s={selected} places={places} onBack={() => setSelectedId(null)} />
          ) : (
            <>
              <div className="space-y-3 border-b border-border p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input className="h-9 pl-9" placeholder="Search roads, highways or hazards" aria-label="Search roads" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <FilterChips
                  label="Filter by road condition"
                  value={filter}
                  onChange={setFilter}
                  items={[
                    { key: "all" as const, label: "All", count: segments.length },
                    ...counts.map(({ c, n }) => ({ key: c, label: CONDITION_LABEL[c], count: n, dot: DOT[c] })),
                  ]}
                />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {isLoading ? (
                  <div className="space-y-2 p-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
                ) : shown.length ? (
                  <ul className="divide-y divide-border">
                    {shown.map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(s.id)}
                          className="flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                        >
                          <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOT[s.road_condition])} aria-label={CONDITION_LABEL[s.road_condition]} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">{s.name}</span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {[s.highway_ref, km(s.distance_km), `up to ${CATEGORY_SHORT_LABEL[s.max_vehicle_category]}`].filter(Boolean).join(", ")}
                            </span>
                          </span>
                          {s.passability !== "open" ? (
                            <span className="shrink-0 rounded bg-destructive/10 px-1.5 py-px text-xs font-medium text-destructive">{PASSABILITY_LABEL[s.passability]}</span>
                          ) : s.hazards.length ? (
                            <span className="flex shrink-0 items-center gap-1 text-xs text-warning" title={s.hazards.map(hazardLabel).join(", ")}>
                              <TriangleAlert className="size-3.5" />
                              {s.hazards.length}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState icon={<Route />} title={term ? "No road matches that search" : "No roads in this condition"} className="m-3" />
                )}
              </div>
              <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">{DEMO_DATA_NOTE}</p>
            </>
          )}
        </aside>

        <div className="order-1 h-80 min-w-0 lg:order-2 lg:h-auto lg:flex-1">
          {isLoading ? (
            <Skeleton className="size-full rounded-none" />
          ) : (
            <NetworkMap segments={shown} selected={selected} fitRoads className="size-full rounded-none border-0" />
          )}
        </div>
      </div>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function RoadDetail({ s, places, onBack }: { s: RoadSegment; places: Map<string, MapLocation>; onBack: () => void }) {
  const place = (id: string) => {
    const p = places.get(id);
    return p ? `${p.name}${p.district ? `, ${p.district}` : ""}` : "Unknown place";
  };
  const limit = (v: number | null, unit: string) => (v == null ? "No limit" : `${formatNumber(v, v % 1 ? 1 : 0)} ${unit}`);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border p-3">
        <Button variant="ghost" size="sm" className="-ml-2 h-8 text-muted-foreground" onClick={onBack}>
          <ArrowLeft />
          All roads
        </Button>
        {s.passability === "blocked" ? <ReopenRoadDialog road={s} /> : <BlockRoadDialog road={s} />}
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold leading-snug">{s.name}</h3>
            <HaulBadge status={s.road_condition} label={CONDITION_LABEL} />
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
            {place(s.from_location_id)}
            <ArrowRight className="size-3.5" />
            {place(s.to_location_id)}
          </p>
          {s.passability !== "open" ? (
            <p className="mt-2 rounded-md bg-destructive/10 px-2.5 py-1.5 text-xs font-medium text-destructive">
              {s.passability === "blocked" ? "Closed to all traffic. Route planning skips this road." : "Traffic is restricted on this road."}
            </p>
          ) : null}
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Fact label="Length" value={km(s.distance_km)} />
          <Fact label="Highway" value={s.highway_ref ?? "None"} />
          <Fact label="Largest truck" value={CATEGORY_SHORT_LABEL[s.max_vehicle_category]} />
          <Fact label="Road width" value={`${formatNumber(s.road_width_m, 1)} m`} />
          <Fact label="Steepest grade" value={`${formatNumber(s.gradient_percent, 1)}%`} />
          <Fact label="Bridge limit" value={limit(s.bridge_max_tonnes, "t")} />
          {s.max_axle_load_tonnes != null ? <Fact label="Axle limit" value={limit(s.max_axle_load_tonnes, "t")} /> : null}
          {s.max_height_m != null ? <Fact label="Height limit" value={limit(s.max_height_m, "m")} /> : null}
          {s.min_turning_radius_m != null ? <Fact label="Tightest bend" value={limit(s.min_turning_radius_m, "m")} /> : null}
        </dl>

        {s.bridge_restriction ? <p className="text-sm">{s.bridge_restriction}</p> : null}

        <div>
          <h4 className="text-xs text-muted-foreground">Hazards</h4>
          {s.hazards.length ? (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {s.hazards.map((h) => (
                <li key={h} className="rounded bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">{hazardLabel(h)}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm">None reported</p>
          )}
        </div>

        {s.surveyor_notes ? (
          <div>
            <h4 className="text-xs text-muted-foreground">Surveyor notes</h4>
            <p className="mt-1 text-sm leading-relaxed">{s.surveyor_notes}</p>
          </div>
        ) : null}

        <p className="border-t border-border pt-3 text-xs text-muted-foreground">
          {SOURCE[s.data_source]}, surveyed {s.last_surveyed_at ? formatDate(s.last_surveyed_at) : "never"}
          {s.geometry_source === "approximate" ? ". The line on the map is approximate." : "."}
        </p>
      </div>
    </div>
  );
}
