"use client";
import * as React from "react";
import { Combine, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, StatCard } from "@/components/common/misc";
import { NetworkMap, TransportChain, km, tonnes } from "@/features/haul/parts";
import { useHaulOrders, useNetwork, useSharedLoad } from "@/lib/api/haul-hooks";
import type { HaulOrder } from "@/lib/api/haul-types";
import { formatNPR, formatNumber } from "@/lib/formatting";

export default function SharedLoadsPage() {
  const { data: orders, isLoading } = useHaulOrders();
  const { data: net } = useNetwork();
  const run = useSharedLoad();
  const [a, setA] = React.useState("");
  const [b, setB] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const open = (orders ?? []).filter((o) => o.status !== "delivered");
  const pairs = open
    .flatMap((x, i) => open.slice(i + 1).filter((y) => x.factory_id === y.factory_id && x.customer_id !== y.customer_id).map((y) => [x, y] as const))
    .slice(0, 4);

  function compare(x = a, y = b) {
    if (!x || !y) return setError("Choose two orders.");
    if (x === y) return setError("Choose two different orders.");
    setError(null);
    run.mutate([x, y], { onError: (e) => setError(e.message) });
  }

  const r = run.data;
  const label = (o: HaulOrder) => `${o.order_number}: ${o.customer_name}, ${tonnes(o.total_weight_kg)}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shared loads"
        description="Could two clients' cargo ride the same trucks for part of the way? The engine plans each alone, finds the stretch they share and only says yes when it saves truck runs."
      />

      <Card>
        <CardContent className="grid gap-4 pt-6 md:grid-cols-[1fr_1fr_auto]">
          {[["First order", a, setA], ["Second order", b, setB]].map(([text, value, set]) => (
            <div key={text as string} className="grid gap-1.5">
              <Label>{text as string}</Label>
              <Select value={value as string} onValueChange={set as (v: string) => void}>
                <SelectTrigger className="h-10 w-full" aria-label={text as string}><SelectValue placeholder="Choose an order" /></SelectTrigger>
                <SelectContent>{open.map((o) => <SelectItem key={o.id} value={o.id}>{label(o)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          ))}
          <div className="flex items-end">
            <Button className="h-10 w-full" onClick={() => compare()} disabled={run.isPending || isLoading}>
              <Combine className="size-4" />
              {run.isPending ? "Comparing…" : "Compare"}
            </Button>
          </div>
          {error ? <p role="alert" className="text-sm text-destructive md:col-span-3">{error}</p> : null}
          {pairs.length ? (
            <div className="md:col-span-3">
              <p className="mb-2 text-sm font-medium">Same factory, different clients</p>
              <div className="flex flex-wrap gap-2">
                {pairs.map(([x, y]) => (
                  <Button key={`${x.id}${y.id}`} size="sm" variant="outline" onClick={() => { setA(x.id); setB(y.id); compare(x.id, y.id); }}>
                    {x.order_number} with {y.order_number}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {run.isPending ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : !r ? (
        <EmptyState icon={<Combine />} title="Pick two orders to compare" description="Loads from the same factory heading the same way share best." />
      ) : !r.feasible ? (
        <div role="status" className="rounded-xl border border-warning/30 bg-warning/8 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold"><TriangleAlert className="size-4" />Not worth sharing</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">{[...r.blockers, ...r.notes].map((x) => <li key={x}>{x}</li>)}</ul>
          {r.alone_total_npr ? <p className="mt-2">Separately the two runs cost {formatNPR(r.alone_total_npr)}.</p> : null}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Saving" value={formatNPR(r.saving_npr)} sub={`${formatNumber(r.saving_percent, 1)}% off running separately`} />
            <StatCard label="Truck runs saved" value={formatNumber(r.trips_saved)} />
            <StatCard label="Shared stretch" value={km(r.shared_distance_km)} sub={`${r.from_location_name} to ${r.split_location_name}`} />
            <StatCard label="Combined load" value={tonnes(r.combined_weight_kg)} sub={`Split handling ${formatNPR(r.split_handling_npr)}`} />
          </div>
          {r.notes.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul> : null}
          <Card className="overflow-hidden">
            <CardHeader><CardTitle className="text-base">Who pays what</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead className="text-right">Cargo share</TableHead>
                    <TableHead className="text-right">Shared stretch</TableHead>
                    <TableHead className="text-right">Own onward leg</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Alone</TableHead>
                    <TableHead className="text-right">Saves</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {r.shares.map((s) => (
                    <TableRow key={s.customer_id}>
                      <TableCell>
                        <span className="block font-medium">{s.customer_name}</span>
                        <span className="font-mono text-xs text-muted-foreground">{s.order_number}</span>
                      </TableCell>
                      <TableCell className="text-right font-mono">{formatNumber(s.weight_share_percent, 1)}%</TableCell>
                      <TableCell className="text-right font-mono">{formatNPR(s.shared_leg_npr)}</TableCell>
                      <TableCell className="text-right font-mono">{formatNPR(s.own_leg_npr)}</TableCell>
                      <TableCell className="text-right font-mono font-medium">{formatNPR(s.total_npr)}</TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">{formatNPR(s.alone_npr)}</TableCell>
                      <TableCell className="text-right font-mono text-success">{formatNPR(s.saving_npr)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="grid gap-6 xl:grid-cols-2">
            {net ? <NetworkMap segments={net.segments} plan={r.shared_plan} className="h-96" /> : null}
            {r.shared_plan ? (
              <Card>
                <CardHeader><CardTitle className="text-base">Shared trucks to {r.split_location_name}</CardTitle></CardHeader>
                <CardContent><TransportChain plan={r.shared_plan} /></CardContent>
              </Card>
            ) : null}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {r.onward_plans.map((o) => (
              <Card key={o.customer_id}>
                <CardHeader><CardTitle className="text-base">{o.customer_name}: onward</CardTitle></CardHeader>
                <CardContent>
                  {o.drops_at_split ? (
                    <p className="text-sm text-muted-foreground">Unloads at the split point. No onward leg.</p>
                  ) : o.plan ? (
                    <TransportChain plan={o.plan} />
                  ) : (
                    <p className="text-sm text-muted-foreground">No onward plan.</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
