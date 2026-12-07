"use client";
import * as React from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CountTabs, StatCard } from "@/components/common/misc";
import { HaulBadge, NetworkMap, km } from "@/features/haul/parts";
import { useNetwork } from "@/lib/api/haul-hooks";
import { formatDate, formatNumber } from "@/lib/formatting";
import { CATEGORY_SHORT_LABEL, CONDITION_LABEL, CONDITION_ORDER, DEMO_DATA_NOTE, PASSABILITY_LABEL } from "@/lib/network/constants";
import type { RoadCondition } from "@/lib/network/types";

export default function AreaCoveredPage() {
  const { data, isLoading } = useNetwork();
  const [filter, setFilter] = React.useState<RoadCondition | "all">("all");
  const segments = data?.segments ?? [];
  const shown = (filter === "all" ? segments : segments.filter((s) => s.road_condition === filter))
    .slice()
    .sort((a, b) => CONDITION_ORDER.indexOf(b.road_condition) - CONDITION_ORDER.indexOf(a.road_condition) || a.name.localeCompare(b.name));
  const totalKm = segments.reduce((t, s) => t + s.distance_km, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Area covered"
        description="The national road network the route engine plans on: highways, feeder roads and the access roads to each site."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Road segments" value={isLoading ? "…" : formatNumber(segments.length)} sub={`${formatNumber(totalKm)} km surveyed`} />
        <StatCard label="Places on the network" value={isLoading ? "…" : formatNumber(data?.locations.length)} sub="Towns, junctions, yards and sites" />
        <StatCard label="Factories" value={isLoading ? "…" : formatNumber(data?.factories.length)} sub="Where loads start" />
        <StatCard label="Project sites" value={isLoading ? "…" : formatNumber(data?.projects.length)} sub={`${formatNumber(data?.customers.length)} clients`} />
      </div>

      {isLoading ? <Skeleton className="h-[440px] rounded-xl" /> : <NetworkMap segments={segments} yards={data?.transfer_points} className="h-[440px]" />}
      <p className="text-xs text-muted-foreground">{DEMO_DATA_NOTE}</p>

      {data ? (
        <CountTabs
          label="Filter by road condition"
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: "all", label: "All", count: segments.length },
            ...CONDITION_ORDER.map((c) => ({ key: c, label: CONDITION_LABEL[c], count: segments.filter((s) => s.road_condition === c).length })),
          ]}
        />
      ) : null}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Road</TableHead>
                  <TableHead className="text-right">Length</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Traffic</TableHead>
                  <TableHead>Largest truck</TableHead>
                  <TableHead className="text-right">Width</TableHead>
                  <TableHead className="text-right">Bridge limit</TableHead>
                  <TableHead className="text-right">Gradient</TableHead>
                  <TableHead>Surveyed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="max-w-72">
                      <span className="block font-medium">{s.name}</span>
                      <span className="block truncate text-xs text-muted-foreground" title={s.hazards.join(", ")}>
                        {[s.highway_ref, s.hazards.length ? `${s.hazards.length} hazard${s.hazards.length === 1 ? "" : "s"}` : null].filter(Boolean).join(", ") || "No hazards noted"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono">{km(s.distance_km)}</TableCell>
                    <TableCell><HaulBadge status={s.road_condition} label={CONDITION_LABEL} /></TableCell>
                    <TableCell>{PASSABILITY_LABEL[s.passability]}</TableCell>
                    <TableCell>{CATEGORY_SHORT_LABEL[s.max_vehicle_category]}</TableCell>
                    <TableCell className="text-right font-mono">{formatNumber(s.road_width_m, 1)} m</TableCell>
                    <TableCell className="text-right font-mono">{s.bridge_max_tonnes ? `${formatNumber(s.bridge_max_tonnes)} t` : "None"}</TableCell>
                    <TableCell className="text-right font-mono">{formatNumber(s.gradient_percent, 1)}%</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(s.last_surveyed_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
