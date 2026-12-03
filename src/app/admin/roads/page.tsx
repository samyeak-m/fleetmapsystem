"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { MapCanvas } from "@/components/maps/map";
import { RoadConditionsTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { roadNetwork, VALLEY_CENTER } from "@/mocks/geo";
import { useRoadConditions } from "@/lib/api/hooks";

const LEGEND = [
  { c: "#287c61", l: "Good" },
  { c: "#9aa14a", l: "Fair" },
  { c: "#c58a32", l: "Poor" },
  { c: "#c54d43", l: "Closure / blocked" },
  { c: "#35607d", l: "Flooded" },
];

export default function AdminRoadsPage() {
  const { data, isLoading } = useRoadConditions();
  return (
    <div>
      <PageHeader title="Roads & conditions" description="Historical reports are kept — new reports never overwrite old ones." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-[380px] overflow-hidden rounded-lg border border-border shadow-xs">
          <MapCanvas center={VALLEY_CENTER} zoom={11.5} roads={roadNetwork} showRoads className="size-full" />
        </div>
        <div className="flex flex-wrap items-center gap-4 self-start rounded-lg border border-border bg-card p-4 text-sm shadow-xs">
          {LEGEND.map((x) => (
            <span key={x.l} className="inline-flex items-center gap-2">
              <span className="size-3 rounded-full" style={{ background: x.c }} /> {x.l}
            </span>
          ))}
        </div>
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <RoadConditionsTable reports={data ?? []} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
