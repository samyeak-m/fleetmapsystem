"use client";
import * as React from "react";
import Link from "next/link";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { CircleCheck, Construction, IdCard, PackageX, Timer, TriangleAlert, Truck, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { StatusBadge } from "@/components/common/status-badge";
import { AssignVehicleDialog, ReportRoadDialog } from "@/features/create/create-dialogs";
import { useDrivers, useOrders, useRoadConditions, useSettings, useVehicles } from "@/lib/api/hooks";
import { formatDate, sentenceFromSnake } from "@/lib/formatting";
import { cn } from "@/lib/utils";

type Severity = "critical" | "warning";

interface Exception {
  id: string;
  severity: Severity;
  icon: LucideIcon;
  title: string;
  detail: string;
  action?: React.ReactNode;
}

const WAITING = ["confirmed", "awaiting_dispatch"];
const DAY = 86_400_000;

function daysUntil(isoDate: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${isoDate}T00:00:00`).getTime() - start.getTime()) / DAY);
}

export default function DispatcherExceptionsPage() {
  const href = useWorkspaceHref();
  const orders = useOrders().data;
  const roads = useRoadConditions().data;
  const drivers = useDrivers().data;
  const vehicles = useVehicles().data;
  const settings = useSettings().data;
  const [filter, setFilter] = React.useState<Severity | "all">("all");
  const [now] = React.useState(() => Date.now());

  const loading = !orders || !roads || !drivers || !vehicles || !settings;
  const items: Exception[] = loading
    ? []
    : [
        ...orders
          .filter((o) => o.status === "failed_delivery")
          .map((o) => ({
            id: o.id, severity: "critical" as const, icon: PackageX,
            title: `${o.code} failed delivery to ${o.destinationDistrict}`,
            detail: `${o.productName}${o.driverName ? `, driven by ${o.driverName}` : ""}. Agree a new slot with the buyer and plan it again.`,
            action: <Button size="sm" variant="outline" asChild><Link href={href(`/dispatcher/planning?order=${encodeURIComponent(o.code)}`)}>Plan again</Link></Button>,
          })),
        ...roads
          .filter((r) => r.state === "active_closure" || r.state === "unverified")
          .map((r) => ({
            id: r.id, severity: r.state === "active_closure" ? ("critical" as const) : ("warning" as const),
            icon: Construction,
            title: r.state === "active_closure" ? `${r.roadName} is closed` : `Unverified report on ${r.roadName}`,
            detail: `${sentenceFromSnake(r.condition)}, reported by ${r.reporter} on ${formatDate(r.reportedAt)}.${r.expectedExpiry ? ` Expected to clear ${formatDate(r.expectedExpiry)}.` : ""} Routes through it need a check.`,
          })),
        ...orders
          .filter((o) => WAITING.includes(o.status) && now - new Date(o.createdAt).getTime() > DAY)
          .map((o) => ({
            id: `wait-${o.id}`, severity: "warning" as const, icon: Timer,
            title: `${o.code} has waited more than a day for a vehicle`,
            detail: `${o.productName} to ${o.destinationDistrict}, confirmed ${formatDate(o.createdAt)}.`,
            action: <AssignVehicleDialog order={o} />,
          })),
        ...drivers.flatMap((d) => {
          const left = daysUntil(d.licenceExpiry);
          if (left > 30) return [];
          return [{
            id: `lic-${d.id}`, severity: left < 0 ? ("critical" as const) : ("warning" as const), icon: IdCard,
            title: left < 0 ? `${d.name}'s licence has expired` : `${d.name}'s licence expires in ${left} ${left === 1 ? "day" : "days"}`,
            detail: left < 0
              ? `Expired ${formatDate(d.licenceExpiry)}. They can't be assigned until it's renewed.`
              : `Valid until ${formatDate(d.licenceExpiry)}. Ask for the renewal before then.`,
          }];
        }),
        ...(settings.requireVerifiedVehicles
          ? vehicles
              .filter((v) => !v.verified && v.availability === "available")
              .map((v) => ({
                id: `ver-${v.id}`, severity: "warning" as const, icon: Truck,
                title: `${v.registration} can't be assigned yet`,
                detail: `${v.typeLabel} from ${v.providerName} is waiting for document checks.`,
              }))
          : []),
      ].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "critical" ? -1 : 1));

  const shown = filter === "all" ? items : items.filter((e) => e.severity === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exceptions"
        description="Anything that can stop a delivery: failed drops, road closures, long waits and crew paperwork."
        action={<ReportRoadDialog reporter="Dispatcher" variant="outline" />}
      />

      {loading ? (
        <>
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </>
      ) : (
        <>
          <CountTabs
            label="Filter exceptions"
            value={filter}
            onChange={setFilter}
            tabs={[
              { key: "all", label: "All", count: items.length },
              { key: "critical", label: "Critical", count: items.filter((e) => e.severity === "critical").length },
              { key: "warning", label: "Warning", count: items.filter((e) => e.severity === "warning").length },
            ]}
          />
          {shown.length ? (
            <ul className="grid gap-2.5">
              {shown.map((e) => (
                <li key={e.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-xs sm:flex-nowrap">
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      e.severity === "critical" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning",
                    )}
                  >
                    <e.icon className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {e.title}
                      <StatusBadge variant={e.severity === "critical" ? "destructive" : "warning"}>
                        {e.severity === "critical" ? "Critical" : "Warning"}
                      </StatusBadge>
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{e.detail}</p>
                  </div>
                  {e.action ? <div className="ml-12 shrink-0 sm:ml-0">{e.action}</div> : null}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<CircleCheck />} title="Nothing needs attention" description="Failed deliveries, closures and crew issues show up here." />
          )}
        </>
      )}
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <TriangleAlert className="size-3.5" /> Built from live orders, road reports, drivers and vehicles. It updates as they change.
      </p>
    </div>
  );
}
