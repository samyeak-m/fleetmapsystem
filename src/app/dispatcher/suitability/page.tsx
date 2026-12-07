"use client";
import * as React from "react";
import Link from "next/link";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { ChevronRight, Route, ShieldCheck } from "lucide-react";
import type { Order, SuitabilityVerdict } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, Unknown } from "@/components/common/misc";
import { AvailabilityBadge, VerdictBadge } from "@/components/common/status-badge";
import { CHECK_ICON, SuitabilityTable } from "@/components/logistics/suitability-table";
import { useOrders, useProducts, useRoadConditions, useVehicles } from "@/lib/api/hooks";
import { estimateCargo } from "@/lib/logistics/cargo";
import { evaluateSuitability, summariseRoads } from "@/lib/logistics/suitability";
import { formatNumber, unitLabel } from "@/lib/formatting";
import { cn } from "@/lib/utils";

const QUEUE = ["confirmed", "awaiting_dispatch", "quotation_received", "awaiting_buyer_approval"];
const COLUMNS = [
  ["payload", "Payload"],
  ["dimensions", "Dimensions"],
  ["weight_restriction", "Bridge limit"],
  ["road_condition", "Road"],
  ["closure", "Closure"],
] as const;
const RANK: Record<SuitabilityVerdict, number> = { feasible: 0, warning: 1, not_feasible: 2 };

export default function DispatcherSuitabilityPage() {
  const href = useWorkspaceHref();
  const { data: orders, isLoading } = useOrders();
  const { data: catalogue } = useProducts({ perPage: 100 });
  const { data: vehicles } = useVehicles();
  const { data: roads } = useRoadConditions();
  const queue = (orders ?? []).filter((o) => QUEUE.includes(o.status));
  const [picked, setPicked] = React.useState<string>();
  const [open, setOpen] = React.useState<string | null>(null);
  const order: Order | undefined = queue.find((o) => o.id === picked) ?? queue[0];

  const product = order && catalogue?.items.find((p) => p.name === order.productName && p.supplierName === order.supplierName);
  const cargo = product && order ? estimateCargo(product, order.quantity) : { weightKg: null, maxDimensionM: null, indivisible: false, heaviestPieceKg: null };
  const summary = summariseRoads(roads ?? []);
  const results = (vehicles ?? [])
    .map((v) => ({ v, r: evaluateSuitability(v, cargo, summary) }))
    .sort((a, b) => RANK[a.r.verdict] - RANK[b.r.verdict] || a.v.maxPayloadKg - b.v.maxPayloadKg);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suitability"
        description="Check every vehicle in the fleet against one order's load and today's road reports."
        action={<Button asChild><Link href={href("/dispatcher/planning")}><Route className="size-4" /> Plan a delivery</Link></Button>}
      />

      {isLoading ? (
        <Skeleton className="h-28 rounded-xl" />
      ) : !order ? (
        <EmptyState icon={<ShieldCheck />} title="No orders to check" description="Orders in the delivery queue show up here." />
      ) : (
        <>
          <section className="grid gap-5 rounded-xl border border-border bg-card p-5 shadow-xs md:grid-cols-[minmax(0,22rem)_1fr]">
            <div className="grid content-start gap-1.5">
              <Label htmlFor="order">Order</Label>
              <Select value={order.id} onValueChange={setPicked}>
                <SelectTrigger id="order" className="h-10 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {queue.map((o) => (
                    <SelectItem key={o.id} value={o.id}>{o.code}, {o.productName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {formatNumber(order.quantity)} {unitLabel(order.unit)} to {order.destinationDistrict}
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Load weight</dt>
                <dd className="mt-1 font-mono text-lg font-semibold">
                  {cargo.weightKg == null ? <Unknown /> : `${formatNumber(cargo.weightKg)} kg`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Longest item</dt>
                <dd className="mt-1 font-mono text-lg font-semibold">
                  {cargo.maxDimensionM == null ? <Unknown /> : `${formatNumber(cargo.maxDimensionM, 1)} m`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Load</dt>
                <dd className="mt-1 font-medium">{cargo.indivisible ? "One piece, can't split" : "Can split across trips"}</dd>
              </div>
            </dl>
          </section>

          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Availability</TableHead>
                    {COLUMNS.map(([k, label]) => <TableHead key={k}>{label}</TableHead>)}
                    <TableHead>Verdict</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map(({ v, r }) => (
                    <React.Fragment key={v.id}>
                    <TableRow>
                      <TableCell>
                        <button
                          type="button"
                          aria-expanded={open === v.id}
                          onClick={() => setOpen(open === v.id ? null : v.id)}
                          className="group flex items-start gap-1.5 rounded text-left focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <ChevronRight className={cn("mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform", open === v.id && "rotate-90")} />
                          <span>
                            <span className="block font-mono text-xs group-hover:underline">{v.registration}</span>
                            <span className="block text-xs text-muted-foreground">{v.typeLabel}, {formatNumber(v.maxPayloadKg)} kg</span>
                          </span>
                        </button>
                      </TableCell>
                      <TableCell><AvailabilityBadge status={v.availability} /></TableCell>
                      {COLUMNS.map(([k]) => {
                        const c = r.checks.find((x) => x.key === k);
                        if (!c) return <TableCell key={k} />;
                        const meta = CHECK_ICON[c.status];
                        const Icon = meta.icon;
                        return (
                          <TableCell key={k} title={c.explanation}>
                            <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", meta.className)}>
                              <Icon className="size-3.5 shrink-0" /> {meta.word}
                            </span>
                          </TableCell>
                        );
                      })}
                      <TableCell><VerdictBadge verdict={r.verdict} /></TableCell>
                    </TableRow>
                    {open === v.id ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={COLUMNS.length + 3} className="bg-muted/40 p-4 whitespace-normal">
                          <SuitabilityTable result={r} />
                        </TableCell>
                      </TableRow>
                    ) : null}
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground">
            Unknown is never treated as safe. Open a vehicle to see the reason behind each result. Rules {results[0]?.r.rulesVersion ?? "not loaded"}.
          </p>
        </>
      )}
    </div>
  );
}
