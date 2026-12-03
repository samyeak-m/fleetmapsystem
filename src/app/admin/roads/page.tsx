"use client";
import { CircleCheck, Construction, TriangleAlert } from "lucide-react";
import type { RoadConditionReport } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { ReportRoadDialog } from "@/features/create/create-dialogs";
import { MapCanvas } from "@/components/maps/map";
import { RoadConditionsTable, RoadStateBadge } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { roadNetwork, VALLEY_CENTER } from "@/mocks/geo";
import { useRoadConditions } from "@/lib/api/hooks";
import { formatDate, sentenceFromSnake } from "@/lib/formatting";

const newestFirst = (a: RoadConditionReport, b: RoadConditionReport) => b.reportedAt.localeCompare(a.reportedAt);

function Attention({ reports }: { reports: RoadConditionReport[] }) {
  const of = (...s: RoadConditionReport["state"][]) => reports.filter((r) => s.includes(r.state));
  const open = of("active_closure", "unverified").sort(newestFirst);
  const counts = [
    { label: "Current", value: of("current").length },
    { label: "Active closures", value: of("active_closure").length },
    { label: "Unverified", value: of("unverified").length },
    { label: "Past", value: of("historical", "expired").length },
  ];

  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <dl className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
        {counts.map((c) => (
          <div key={c.label} className="bg-card px-4 py-3.5">
            <dt className="text-xs text-muted-foreground">{c.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{c.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex min-h-0 flex-1 flex-col p-5 pb-0">
        <h3 className="text-sm font-semibold">Needs attention</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Closures route around these roads. Unverified reports are treated as unknown, never as safe.</p>
        {open.length ? (
          <ul className="-mx-1 mt-4 grid max-h-80 min-h-0 content-start gap-2.5 overflow-y-auto overscroll-contain px-1 pb-5 [scrollbar-width:thin] lg:max-h-none">
            {open.map((r) => {
              const Icon = r.state === "active_closure" ? Construction : TriangleAlert;
              return (
                <li key={r.id} className="flex items-start gap-3 rounded-lg bg-muted/40 p-3">
                  <span
                    className={
                      r.state === "active_closure"
                        ? "grid size-8 shrink-0 place-items-center rounded-md bg-destructive/10 text-destructive"
                        : "grid size-8 shrink-0 place-items-center rounded-md bg-warning/15 text-warning"
                    }
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{r.roadName}</span>
                    <span className="block text-xs text-muted-foreground">
                      {sentenceFromSnake(r.condition)}, {r.severity} severity
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {r.reporter}, {formatDate(r.reportedAt)}
                      {r.expectedExpiry ? `. Clears ${formatDate(r.expectedExpiry)}` : ""}
                    </span>
                  </span>
                  <RoadStateBadge state={r.state} />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <CircleCheck className="size-4 text-success" /> No closures or unverified reports.
          </p>
        )}
      </div>
    </section>
  );
}

export default function AdminRoadsPage() {
  const { data, isLoading } = useRoadConditions();
  const reports = data ? [...data].sort(newestFirst) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roads & conditions"
        description="Historical reports are kept. New reports never overwrite old ones."
        action={<ReportRoadDialog reporter="Admin" />}
      />

      <div className="grid gap-4 lg:h-[440px] lg:grid-cols-[3fr_2fr]">
        <div className="h-[400px] overflow-hidden rounded-xl border border-border shadow-xs lg:h-full">
          <MapCanvas center={VALLEY_CENTER} zoom={11.5} roads={roadNetwork} showRoads className="size-full" />
        </div>
        {isLoading ? <Skeleton className="h-[400px] rounded-xl lg:h-full" /> : <Attention reports={reports} />}
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <header className="flex items-center gap-2 border-b border-border px-5 py-4">
          <h3 className="font-semibold">All reports</h3>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">{reports.length}</span>
          <span className="ml-auto text-xs text-muted-foreground">Newest first</span>
        </header>
        {isLoading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : (
          <RoadConditionsTable reports={reports} />
        )}
      </section>
    </div>
  );
}
