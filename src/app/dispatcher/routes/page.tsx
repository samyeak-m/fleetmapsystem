"use client";
import * as React from "react";
import { toast } from "sonner";
import { ArrowUpDown, Check, ChevronDown, Route, TriangleAlert, Truck, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NetworkMap, PlanCost, TransportChain, hours, km } from "@/features/haul/parts";
import { useCreateHaulDelivery, useHaulOrders, useNetwork, usePlanRoute } from "@/lib/api/haul-hooks";
import type { PlanInput } from "@/lib/api/haul-types";
import { formatNPR, sentenceFromSnake } from "@/lib/formatting";
import { CATEGORY_CODES, CATEGORY_SHORT_LABEL } from "@/lib/network/constants";
import type { RoutePlan, VehicleCategoryCode } from "@/lib/network/types";
import { cn } from "@/lib/utils";

const AUTO = "auto";

export default function RouteIntelligencePage() {
  const { data: net, isLoading } = useNetwork();
  const { data: orders } = useHaulOrders();
  const planner = usePlanRoute();
  const deliver = useCreateHaulDelivery();

  const [orderId, setOrderId] = React.useState("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [tonnes, setTonnes] = React.useState("");
  const [forced, setForced] = React.useState<string[]>([]);
  const [overrides, setOverrides] = React.useState<Record<string, VehicleCategoryCode>>({});
  const [fuel, setFuel] = React.useState("");
  const [margin, setMargin] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const places = React.useMemo(() => [...(net?.locations ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [net]);
  const yards = net?.transfer_points ?? [];
  const [plan, setPlan] = React.useState<RoutePlan | null>(null);
  const plannable = (orders ?? []).filter((o) => !o.delivery_id);
  const order = plannable.find((o) => o.id === orderId);

  function pickOrder(id: string) {
    const o = plannable.find((x) => x.id === id);
    const fac = net?.factories.find((f) => f.id === o?.factory_id);
    const prj = net?.projects.find((p) => p.id === o?.project_id);
    setOrderId(id);
    if (fac?.location_id) setFrom(fac.location_id);
    if (prj?.location_id) setTo(prj.location_id);
    if (o) setTonnes(String(o.total_weight_kg / 1000));
    setForced([]);
    setOverrides({});
  }

  function request(next: Partial<Pick<PlanInput, "forced_transfer_location_ids" | "vehicle_overrides">> = {}): PlanInput | null {
    const t = Number(tonnes);
    if (!from || !to) return setError("Choose where the load starts and where it's going."), null;
    if (from === to) return setError("Start and destination must be different places."), null;
    if (!tonnes.trim() || !Number.isFinite(t) || t < 0.1 || t > 500) return setError("Cargo must be between 0.1 and 500 tonnes."), null;
    const f = fuel.trim() ? Number(fuel) : undefined;
    const m = margin.trim() ? Number(margin) : undefined;
    if (f !== undefined && !(f >= 1 && f <= 1000)) return setError("Diesel price must be between 1 and 1,000 NPR per litre."), null;
    if (m !== undefined && !(m >= 0 && m <= 100)) return setError("Margin must be between 0 and 100%."), null;
    setError(null);
    return {
      from_location_id: from,
      to_location_id: to,
      cargo_weight_kg: Math.round(t * 1000),
      forced_transfer_location_ids: next.forced_transfer_location_ids ?? forced,
      vehicle_overrides: next.vehicle_overrides ?? overrides,
      pricing_overrides: { fuel_price_npr: f, margin_percent: m },
    };
  }

  const run = (next?: Parameters<typeof request>[0]) => {
    const input = request(next);
    if (input) planner.mutate(input, { onSuccess: setPlan, onError: (e) => setError(e.message) });
  };

  function toggleYard(id: string) {
    const next = forced.includes(id) ? forced.filter((x) => x !== id) : [...forced, id];
    setForced(next);
    if (plan) run({ forced_transfer_location_ids: next });
  }

  function setLegTruck(leg: number, code: string) {
    const next = { ...overrides };
    if (code === AUTO) delete next[leg];
    else next[leg] = code as VehicleCategoryCode;
    setOverrides(next);
    run({ vehicle_overrides: next });
  }

  function book() {
    if (!order) return;
    deliver.mutate(
      { order_id: order.id, forced_transfer_location_ids: forced, vehicle_overrides: overrides },
      {
        onSuccess: (d) => toast.success(`${d.delivery_number} created for ${order.order_number}.`),
        onError: (e) => toast.error(e.message),
      },
    );
  }

  if (isLoading) return <Skeleton className="h-[600px] rounded-xl" />;

  const chosenYards = yards.filter((y) => forced.includes(y.location_id));
  const freeYards = yards.filter((y) => !forced.includes(y.location_id));
  const swap = () => {
    setFrom(to);
    setTo(from);
    setOrderId("");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Route intelligence"
        action={
          order && plan?.feasible ? (
            <Button onClick={book} disabled={deliver.isPending}>
              <Truck className="size-4" />
              {deliver.isPending ? "Creating…" : `Create delivery for ${order.order_number}`}
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:h-[min(44rem,calc(100dvh-10.5rem))] lg:min-h-[34rem] lg:flex-row">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
          className="flex min-h-0 flex-col border-border lg:w-[24rem] lg:shrink-0 lg:border-r"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-4">
            <Field label="Fill from an order" optional>
              <Select value={orderId} onValueChange={pickOrder}>
                <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Choose an order" /></SelectTrigger>
                <SelectContent>
                  {plannable.map((o) => (
                    <SelectItem key={o.id} value={o.id}>{o.order_number}: {o.customer_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 gap-y-3">
              <Field label="Start">
                <Select value={from} onValueChange={(v) => { setFrom(v); setOrderId(""); }}>
                  <SelectTrigger className="h-9 w-full" aria-label="Start"><SelectValue placeholder="Choose a place" /></SelectTrigger>
                  <SelectContent>{places.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Button type="button" variant="outline" size="icon" className="row-span-2 size-9 self-center" onClick={swap} aria-label="Swap start and destination" title="Swap start and destination">
                <ArrowUpDown className="size-4" />
              </Button>
              <Field label="Destination">
                <Select value={to} onValueChange={(v) => { setTo(v); setOrderId(""); }}>
                  <SelectTrigger className="h-9 w-full" aria-label="Destination"><SelectValue placeholder="Choose a place" /></SelectTrigger>
                  <SelectContent>{places.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Cargo (tonnes)">
              <Input className="h-9" inputMode="decimal" value={tonnes} onChange={(e) => { setTonnes(e.target.value); setOrderId(""); }} placeholder="For example 40" />
            </Field>

            <Field label="Force a truck change at" optional>
              <Select value="" onValueChange={toggleYard}>
                <SelectTrigger className="h-9 w-full" aria-label="Add a truck change yard" disabled={!freeYards.length}>
                  <SelectValue placeholder={freeYards.length ? "Add a yard" : "Every yard is added"} />
                </SelectTrigger>
                <SelectContent>
                  {freeYards.map((y) => <SelectItem key={y.id} value={y.location_id}>{y.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {chosenYards.length ? (
                <ul className="flex flex-wrap gap-1.5 pt-1">
                  {chosenYards.map((y) => (
                    <li key={y.id}>
                      <button
                        type="button"
                        onClick={() => toggleYard(y.location_id)}
                        className="inline-flex h-7 items-center gap-1 rounded-full border border-primary bg-primary/10 pl-2.5 pr-1.5 text-xs font-medium text-primary hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-ring"
                        aria-label={`Remove ${y.name}`}
                      >
                        {y.name}
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">Leave empty and the engine picks the yards.</p>
              )}
            </Field>

            <details className="group rounded-lg border border-border" open={!!(fuel || margin) || undefined}>
              <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                Price what-if
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="grid grid-cols-2 gap-3 border-t border-border p-3">
                <Field label="Diesel, NPR per litre">
                  <Input className="h-9" inputMode="decimal" value={fuel} onChange={(e) => setFuel(e.target.value)} placeholder="Current rate" />
                </Field>
                <Field label="Margin (%)">
                  <Input className="h-9" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} placeholder="Current rate" />
                </Field>
              </div>
            </details>
          </div>

          <div className="space-y-2 border-t border-border p-4">
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={planner.isPending}>
              <Route className="size-4" />
              {planner.isPending ? "Planning…" : plan ? "Plan again" : "Plan route"}
            </Button>
          </div>
        </form>

        <div className="h-80 min-w-0 lg:h-auto lg:flex-1">
          <NetworkMap segments={net?.segments ?? []} plan={plan} yards={chosenYards} fitRoads className="size-full rounded-none border-0" />
        </div>
      </div>

      {plan ? (
        <div className="space-y-4">
          {plan.blockers.length ? (
            <Notice tone="destructive" title="This run can't be made">{plan.blockers}</Notice>
          ) : plan.needs_manual_review ? (
            <Notice tone="warning" title="Check before quoting">{plan.review_reasons}</Notice>
          ) : null}

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-xs sm:grid-cols-3 lg:grid-cols-5">
            {[
              ["Distance", km(plan.total_distance_km)],
              ["Total time", hours(plan.total_hours)],
              ["Truck legs", plan.legs.length],
              ["Truck changes", plan.transfers.length],
              ["Price to quote", formatNPR(plan.cost?.final_price_npr)],
            ].map(([label, value]) => (
              <div key={label} className="bg-card px-4 py-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-mono text-lg font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
            <Tabs defaultValue="chain" className="min-w-0">
              <TabsList>
                <TabsTrigger value="chain">Truck chain</TabsTrigger>
                <TabsTrigger value="check">Truck check</TabsTrigger>
              </TabsList>
              <TabsContent value="chain">
                <TransportChain plan={plan} />
              </TabsContent>
              <TabsContent value="check">
                <TruckCheck plan={plan} />
              </TabsContent>
            </Tabs>

            <div className="space-y-4 xl:sticky xl:top-20">
              {plan.legs.length ? (
                <Card className="gap-0 py-0">
                  <CardHeader className="border-b border-border py-3.5"><CardTitle className="text-base">Truck per leg</CardTitle></CardHeader>
                  <CardContent className="space-y-3 py-4">
                    {plan.legs.map((leg) => (
                      <Field key={leg.sequence} label={`Leg ${leg.sequence}: ${leg.from_location_name} to ${leg.to_location_name}`}>
                        <Select value={overrides[leg.sequence] ?? AUTO} onValueChange={(v) => setLegTruck(leg.sequence, v)}>
                          <SelectTrigger className="h-9 w-full"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value={AUTO}>Engine choice ({CATEGORY_SHORT_LABEL[leg.category_code]})</SelectItem>
                            {CATEGORY_CODES.map((c) => <SelectItem key={c} value={c}>{CATEGORY_SHORT_LABEL[c]} truck</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </Field>
                    ))}
                  </CardContent>
                </Card>
              ) : null}
              <Card className="gap-0 py-0">
                <CardHeader className="border-b border-border py-3.5"><CardTitle className="text-base">Price</CardTitle></CardHeader>
                <CardContent className="py-3"><PlanCost plan={plan} /></CardContent>
              </Card>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, optional, children }: { label: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label>
        {label}
        {optional ? <span className="font-normal text-muted-foreground">(optional)</span> : null}
      </Label>
      {children}
    </div>
  );
}

function Notice({ tone, title, children }: { tone: "destructive" | "warning"; title: string; children: string[] }) {
  return (
    <div role="status" className={cn("rounded-xl border p-4 text-sm", tone === "destructive" ? "border-destructive/30 bg-destructive/5" : "border-warning/30 bg-warning/8")}>
      <p className="flex items-center gap-2 font-semibold">
        <TriangleAlert className="size-4" />
        {title}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
        {children.map((r) => <li key={r}>{r}</li>)}
      </ul>
    </div>
  );
}

/** The nine rules, per road on the path, per truck class. */
function TruckCheck({ plan }: { plan: RoutePlan }) {
  const [open, setOpen] = React.useState<string | null>(null);
  const cell = (segId: string, code: VehicleCategoryCode) => plan.compatibility.find((c) => c.segment_id === segId && c.category_code === code);
  const failing = open ? plan.compatibility.filter((c) => c.segment_id === open && !c.compatible) : [];
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Road on the path</TableHead>
              {CATEGORY_CODES.map((c) => <TableHead key={c} className="text-center">{CATEGORY_SHORT_LABEL[c]}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {plan.steps.map(({ segment }) => (
              <TableRow key={segment.id} className="cursor-pointer" onClick={() => setOpen(open === segment.id ? null : segment.id)} aria-expanded={open === segment.id}>
                <TableCell className="max-w-56 truncate font-medium" title={segment.name}>{segment.name}</TableCell>
                {CATEGORY_CODES.map((code) => {
                  const c = cell(segment.id, code);
                  return (
                    <TableCell key={code} className="text-center">
                      {c?.compatible ? (
                        <Check className="mx-auto size-4 text-success" aria-label="Passes" />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-destructive" title={c?.failures.map((f) => f.message).join(" ")}>
                          <X className="size-4" aria-label="Fails" />
                          <span className="text-xs">{c?.failures.length}</span>
                        </span>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="border-t border-border p-4 text-sm">
          {open ? (
            failing.length ? (
              <ul className="space-y-2">
                {failing.map((c) => (
                  <li key={c.category_code}>
                    <span className="font-medium">{CATEGORY_SHORT_LABEL[c.category_code]}:</span>{" "}
                    {c.failures.map((f) => `${sentenceFromSnake(f.rule)}. ${f.message}`).join(" ")}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">Every truck class passes this road.</p>
            )
          ) : (
            <p className="text-muted-foreground">
              Each road is checked for traffic, truck class cap, payload, width, bridge weight, axle load, height, gradient and turning radius. Select a road to see why a class fails.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
