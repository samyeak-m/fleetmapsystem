"use client";
import * as React from "react";
import { ArrowLeft, ClipboardList, Search } from "lucide-react";
import type { RoadConditionReport } from "@/types";
import { MapCanvas } from "@/components/maps/map";
import { RoadStateBadge } from "@/components/logistics/fleet-tables";
import { EmptyState } from "@/components/common/misc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { NEPAL, useAllRoads } from "@/features/haul/parts";
import { formatDate, sentenceFromSnake } from "@/lib/formatting";
import { cn } from "@/lib/utils";

type State = RoadConditionReport["state"];
type Filter = "all" | "attention" | "current" | "past";

const GROUP: Record<Exclude<Filter, "all">, State[]> = {
  attention: ["active_closure", "unverified"],
  current: ["current"],
  past: ["historical", "expired"],
};
const DOT: Record<State, string> = {
  active_closure: "bg-destructive",
  unverified: "bg-warning",
  current: "bg-success",
  historical: "bg-muted-foreground/50",
  expired: "bg-muted-foreground/50",
};
const newestFirst = (a: RoadConditionReport, b: RoadConditionReport) => b.reportedAt.localeCompare(a.reportedAt);

export function FilterChips<K extends string>({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: K;
  onChange: (k: K) => void;
  items: { key: K; label: string; count: number; dot?: string }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <button
          key={i.key}
          type="button"
          aria-pressed={value === i.key}
          onClick={() => onChange(i.key)}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            value === i.key ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {i.dot ? <span className={cn("size-2 rounded-full", i.dot)} /> : null}
          {i.label}
          <span className="tabular-nums">{i.count}</span>
        </button>
      ))}
    </div>
  );
}

export function RoadReports({ reports, isLoading }: { reports: RoadConditionReport[]; isLoading: boolean }) {
  const [filter, setFilter] = React.useState<Filter>("attention");
  const [q, setQ] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const allRoads = useAllRoads();
  const lineFor = React.useCallback(
    (name: string) => allRoads.features.find((f) => name === f.properties?.name || name.startsWith(`${f.properties?.name} `))?.geometry ?? null,
    [allRoads],
  );
  const term = q.trim().toLowerCase();
  const shown = React.useMemo(
    () =>
      reports
        .filter((r) => (filter === "all" || GROUP[filter].includes(r.state)) && (!term || [r.roadName, r.reporter].some((x) => x.toLowerCase().includes(term))))
        .sort(newestFirst),
    [reports, filter, term],
  );
  const mapRoads = React.useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features: shown.flatMap((r) => {
        const geometry = lineFor(r.roadName);
        return geometry ? [{ type: "Feature" as const, properties: { name: r.roadName, condition: r.condition, state: r.state }, geometry }] : [];
      }),
    }),
    [shown, lineFor],
  );
  const selected = reports.find((r) => r.id === selectedId) ?? null;
  const selectedLine = selected ? lineFor(selected.roadName) : null;
  const count = (f: Filter) => (f === "all" ? reports.length : reports.filter((r) => GROUP[f].includes(r.state)).length);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:h-[calc(100dvh-10.5rem)] lg:min-h-[34rem] lg:flex-row">
      <aside className="order-2 flex min-h-0 flex-col border-border lg:order-1 lg:w-[25rem] lg:shrink-0 lg:border-r">
        {selected ? (
          <ReportDetail r={selected} onMap={!!selectedLine} onBack={() => setSelectedId(null)} />
        ) : (
          <>
            <div className="space-y-3 border-b border-border p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="h-9 pl-9" placeholder="Search roads or reporters" aria-label="Search reports" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <FilterChips
                label="Filter reports"
                value={filter}
                onChange={setFilter}
                items={[
                  { key: "attention", label: "Needs attention", count: count("attention"), dot: "bg-destructive" },
                  { key: "current", label: "Current", count: count("current"), dot: "bg-success" },
                  { key: "past", label: "Past", count: count("past"), dot: "bg-muted-foreground/50" },
                  { key: "all", label: "All", count: count("all") },
                ]}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {isLoading ? (
                <div className="space-y-2 p-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
              ) : shown.length ? (
                <ul className="divide-y divide-border">
                  {shown.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        className="flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOT[r.state])} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{r.roadName}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {sentenceFromSnake(r.condition)}, {r.severity} severity
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {r.reporter}, {formatDate(r.reportedAt)}
                          </span>
                        </span>
                        <RoadStateBadge state={r.state} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={<ClipboardList />} title={term ? "No report matches that search" : "Nothing here right now"} className="m-3" />
              )}
            </div>
          </>
        )}
      </aside>

      <div className="order-1 h-80 min-w-0 lg:order-2 lg:h-auto lg:flex-1">
        <MapCanvas
          center={NEPAL.center}
          zoom={NEPAL.zoom}
          roads={mapRoads}
          route={selectedLine as GeoJSON.LineString | null}
          routeLabel="Selected road"
          fitRoads
          className="size-full"
        />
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

function ReportDetail({ r, onMap, onBack }: { r: RoadConditionReport; onMap: boolean; onBack: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border p-3">
        <Button variant="ghost" size="sm" className="-ml-2 h-8 text-muted-foreground" onClick={onBack}>
          <ArrowLeft />
          All reports
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold leading-snug">{r.roadName}</h3>
          <RoadStateBadge state={r.state} />
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Fact label="Condition" value={sentenceFromSnake(r.condition)} />
          <Fact label="Severity" value={sentenceFromSnake(r.severity)} />
          <Fact label="Reported by" value={r.reporter} />
          <Fact label="Reported" value={formatDate(r.reportedAt)} />
          <Fact label="Valid from" value={formatDate(r.validFrom)} />
          <Fact label="Clears" value={r.expectedExpiry ? formatDate(r.expectedExpiry) : "Not set"} />
          <Fact label="Confidence" value={sentenceFromSnake(r.confidence)} />
          <Fact label="Verified" value={r.verified ? "Yes" : "Not yet"} />
        </dl>
        {!onMap ? <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">This road isn&apos;t drawn on the map yet.</p> : null}
      </div>
    </div>
  );
}
