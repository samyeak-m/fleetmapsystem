"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { HaulBadge, Metric, NetworkMap, TransportChain, hours, km, tonnes } from "@/features/haul/parts";
import { ReportDelayDialog } from "@/features/haul/dialogs";
import { useAdvanceLeg, useHaulDeliveries, useHaulDelivery, useNetwork, useReplan } from "@/lib/api/haul-hooks";
import type { HaulDeliveryDetail } from "@/lib/api/haul-types";
import { formatDateTime, formatNPR } from "@/lib/formatting";
import { CATEGORY_CODES, CATEGORY_SHORT_LABEL, DELIVERY_STATUS_LABEL } from "@/lib/network/constants";
import { LEG_ACTION, LEG_STATUS_LABEL, isLegDone, nextLegStatus } from "@/lib/network/legs";
import type { VehicleCategoryCode } from "@/lib/network/types";
import { cn } from "@/lib/utils";

type View = "active" | "delivered" | "all";

export default function ShipmentsPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-[600px] rounded-xl" />}>
      <Shipments />
    </React.Suspense>
  );
}

function Shipments() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data, isLoading } = useHaulDeliveries();
  const [view, setView] = React.useState<View>("active");
  const rows = data ?? [];
  const shown = rows.filter((d) => view === "all" || (view === "delivered") === (d.status === "delivered"));
  const selected = params.get("d") ?? shown[0]?.id ?? null;
  const pick = (id: string) => router.replace(`${pathname}?d=${id}`, { scroll: false });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shipments"
        action={
          rows.length ? (
            <CountTabs
              label="Filter shipments"
              value={view}
              onChange={setView}
              tabs={[
                { key: "active", label: "On the move", count: rows.filter((d) => d.status !== "delivered").length },
                { key: "delivered", label: "Delivered", count: rows.filter((d) => d.status === "delivered").length },
                { key: "all", label: "All", count: rows.length },
              ]}
            />
          ) : undefined
        }
      />
      {isLoading ? (
        <Skeleton className="h-[600px] rounded-xl" />
      ) : !rows.length ? (
        <EmptyState icon={<Truck />} title="No shipments yet" description="Create a delivery from a haulage order." />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
            <ul className="space-y-2 lg:sticky lg:top-20 lg:-m-1 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:p-1" aria-label="Shipments">
              {shown.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => pick(d.id)}
                    aria-current={selected === d.id}
                    className={cn(
                      "w-full rounded-xl border bg-card p-3.5 text-left transition-colors hover:bg-muted/60",
                      selected === d.id ? "border-primary ring-1 ring-primary" : "border-border",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{d.delivery_number}</span>
                      <HaulBadge status={d.status} label={DELIVERY_STATUS_LABEL} />
                    </span>
                    <span className="mt-1 block font-medium">{d.customer_name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{d.project_name}</span>
                    <Progress value={d.progress_percent} className="mt-2.5 h-1.5" aria-label={`${d.progress_percent}% complete`} />
                  </button>
                </li>
              ))}
            </ul>
            {selected ? <Detail id={selected} /> : null}
          </div>
        </>
      )}
    </div>
  );
}

function Detail({ id }: { id: string }) {
  const { data: d, isLoading } = useHaulDelivery(id);
  const { data: net } = useNetwork();
  const advance = useAdvanceLeg();
  if (isLoading) return <Skeleton className="h-[600px] rounded-xl" />;
  if (!d) return <EmptyState icon={<Truck />} title="Shipment not found" />;
  const plan = d.route_plan;
  const canReplan = d.legs.every((l) => l.status === "pending");
  const nextLeg = d.legs.find((l) => !isLegDone(l));

  const move = (seq: number) => {
    const leg = d.legs.find((l) => l.sequence_number === seq)!;
    const to = nextLegStatus(leg);
    if (!to) return;
    advance.mutate(
      { delivery_id: d.id, leg_sequence: seq, leg_status: to },
      { onSuccess: () => toast.success(`Leg ${seq}: ${LEG_STATUS_LABEL[to].toLowerCase()}.`), onError: (e) => toast.error(e.message) },
    );
  };

  return (
    <div className="min-w-0 space-y-4">
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-muted-foreground">{d.delivery_number}, order {d.order_number}</p>
              <p className="text-lg font-semibold">{d.customer_name}</p>
              <p className="text-sm text-muted-foreground">{d.project_name}</p>
            </div>
            <div className="flex items-center gap-2">
              <HaulBadge status={d.status} label={DELIVERY_STATUS_LABEL} />
              {d.status !== "delivered" ? <ReportDelayDialog deliveryId={d.id} /> : null}
            </div>
          </div>
          <Progress value={d.progress_percent} aria-label={`${d.progress_percent}% complete`} />
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 2xl:grid-cols-5">
            <Metric label="Cargo" value={tonnes(d.total_weight_kg)} />
            <Metric label="Distance" value={plan ? km(plan.total_distance_km) : "Not planned"} />
            <Metric label="Planned time" value={plan ? hours(plan.total_hours) : "Not planned"} />
            <Metric label="Quoted price" value={formatNPR(d.quoted_price_npr)} />
            <Metric label="Expected arrival" value={formatDateTime(d.estimated_arrival)} />
          </dl>
        </CardContent>
      </Card>

      {net ? <NetworkMap segments={net.segments} plan={plan} className="h-80" /> : null}

      <Card>
        <CardHeader><CardTitle className="text-base">Delivery legs</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {d.legs.map((l) => {
            const to = nextLegStatus(l);
            const v = l.vehicle_id ? d.vehicles[l.vehicle_id] : null;
            return (
              <div key={l.id} className={cn("flex flex-wrap items-center gap-3 rounded-lg border p-3", nextLeg?.id === l.id ? "border-primary/50 bg-primary/5" : "border-border")}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-sm">{l.sequence_number}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {l.start_location_name} to {l.end_location_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {CATEGORY_SHORT_LABEL[l.category_code]} truck, {v ? `${v.registration_number}${v.driver_name ? `, ${v.driver_name}` : ""}` : "no truck free in this class"}, {km(l.distance_km)}
                    {l.is_transfer_end ? `, truck change at ${l.transfer_point_name}` : ""}
                  </p>
                </div>
                <HaulBadge status={l.status} label={LEG_STATUS_LABEL} />
                {to && nextLeg?.id === l.id ? (
                  <Button size="sm" onClick={() => move(l.sequence_number)} disabled={advance.isPending}>{LEG_ACTION[to]}</Button>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {canReplan && plan ? <Replanner key={d.id} delivery={d} /> : null}

      <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        {plan ? (
          <Card>
            <CardHeader><CardTitle className="text-base">Truck chain</CardTitle></CardHeader>
            <CardContent><TransportChain plan={plan} activeLeg={d.current_leg_sequence} /></CardContent>
          </Card>
        ) : null}
        <Card className="2xl:sticky 2xl:top-20 2xl:max-h-[calc(100dvh-6rem)] 2xl:overflow-y-auto">
          <CardHeader><CardTitle className="text-base">Timeline</CardTitle></CardHeader>
          <CardContent>
            <ol className="relative space-y-4 border-l border-border pl-5">
              {[...d.events].reverse().map((e) => (
                <li key={e.id} className="relative">
                  <span className={cn("absolute -left-[1.6rem] top-1.5 size-2.5 rounded-full ring-4 ring-card", e.event_type === "delayed" ? "bg-destructive" : "bg-primary")} aria-hidden />
                  <p className="text-sm">{e.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(e.created_at)}, {e.actor ?? "Operations desk"}
                    {e.leg_sequence ? `, leg ${e.leg_sequence}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

const AUTO = "auto";

function Replanner({ delivery }: { delivery: HaulDeliveryDetail }) {
  const { data: net } = useNetwork();
  const replan = useReplan();
  const plan = delivery.route_plan!;
  const [forced, setForced] = React.useState<string[]>(() => plan.request.forced_transfer_location_ids ?? []);
  const [trucks, setTrucks] = React.useState<Record<string, VehicleCategoryCode>>(() => plan.request.vehicle_overrides ?? {});

  const submit = () =>
    replan.mutate(
      { delivery_id: delivery.id, forced_transfer_location_ids: forced, vehicle_overrides: trucks },
      { onSuccess: (d) => toast.success(`${d.delivery_number} re-planned: ${d.legs.length} leg${d.legs.length === 1 ? "" : "s"}.`), onError: (e) => toast.error(e.message) },
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Re-plan before loading</CardTitle>
        <p className="text-sm text-muted-foreground">Change where the trucks swap or which class runs a leg. Trucks are reassigned.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Force a truck change at">
          {(net?.transfer_points ?? []).map((y) => {
            const on = forced.includes(y.location_id);
            return (
              <button
                key={y.id}
                type="button"
                aria-pressed={on}
                onClick={() => setForced(on ? forced.filter((x) => x !== y.location_id) : [...forced, y.location_id])}
                className={cn("rounded-full border px-3 py-1 text-xs", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}
              >
                {y.name}
              </button>
            );
          })}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {plan.legs.map((leg) => (
            <Select
              key={leg.sequence}
              value={trucks[leg.sequence] ?? AUTO}
              onValueChange={(v) => {
                const next = { ...trucks };
                if (v === AUTO) delete next[leg.sequence];
                else next[leg.sequence] = v as VehicleCategoryCode;
                setTrucks(next);
              }}
            >
              <SelectTrigger className="h-10 w-full" aria-label={`Truck for leg ${leg.sequence}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={AUTO}>Leg {leg.sequence}: engine choice</SelectItem>
                {CATEGORY_CODES.map((c) => <SelectItem key={c} value={c}>Leg {leg.sequence}: {CATEGORY_SHORT_LABEL[c]} truck</SelectItem>)}
              </SelectContent>
            </Select>
          ))}
        </div>
        <Button onClick={submit} disabled={replan.isPending}>{replan.isPending ? "Re-planning…" : "Re-plan delivery"}</Button>
      </CardContent>
    </Card>
  );
}
