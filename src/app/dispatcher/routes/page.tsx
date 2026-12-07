"use client";
import * as React from "react";
import { toast } from "sonner";
import { Check, Route, TriangleAlert, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/misc";
import { Metric, NetworkMap, PlanCost, TransportChain, hours, km } from "@/features/haul/parts";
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Route intelligence"
        description="Finds the road path, checks every truck class against every road on it, and plans truck changes where the big trucks can't go."
      />

      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Fill from an order" optional>
            <Select value={orderId} onValueChange={pickOrder}>
              <SelectTrigger className="h-10 w-full"><SelectValue placeholder="Choose an order" /></SelectTrigger>
              <SelectContent>
                {plannable.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.order_number}: {o.customer_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Start">
            <Select value={from} onValueChange={(v) => { setFrom(v); setOrderId(""); }}>
              <SelectTrigger className="h-10 w-full" aria-label="Start"><SelectValue placeholder="Choose a place" /></SelectTrigger>
              <SelectContent>{places.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Destination">
            <Select value={to} onValueChange={(v) => { setTo(v); setOrderId(""); }}>
              <SelectTrigger className="h-10 w-full" aria-label="Destination"><SelectValue placeholder="Choose a place" /></SelectTrigger>
              <SelectContent>{places.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Cargo (tonnes)">
            <Input className="h-10" inputMode="decimal" value={tonnes} onChange={(e) => { setTonnes(e.target.value); setOrderId(""); }} placeholder="For example 40" />
          </Field>
          <Field label="Diesel price, NPR per litre" optional>
            <Input className="h-10" inputMode="decimal" value={fuel} onChange={(e) => setFuel(e.target.value)} placeholder="Current rate" />
          </Field>
          <Field label="Margin (%)" optional>
            <Input className="h-10" inputMode="decimal" value={margin} onChange={(e) => setMargin(e.target.value)} placeholder="Current rate" />
          </Field>
          <div className="flex items-end gap-2 sm:col-span-2">
            <Button className="h-10" onClick={() => run()} disabled={planner.isPending}>
              <Route className="size-4" />
              {planner.isPending ? "Planning…" : "Plan route"}
            </Button>
            {order && plan?.feasible ? (
              <Button className="h-10" variant="outline" onClick={book} disabled={deliver.isPending}>
                {deliver.isPending ? "Creating…" : `Create delivery for ${order.order_number}`}
              </Button>
            ) : null}
          </div>
          {error ? <p role="alert" className="text-sm text-destructive sm:col-span-2 lg:col-span-4">{error}</p> : null}
          <div className="sm:col-span-2 lg:col-span-4">
            <p className="mb-2 text-sm font-medium">Force a truck change at</p>
            <div className="flex flex-wrap gap-2">
              {yards.map((y) => {
                const on = forced.includes(y.location_id);
                return (
                  <button
                    key={y.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleYard(y.location_id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition-colors",
                      on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted",
                    )}
                  >
                    {y.name}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Leave these off and the engine picks the yards itself.</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <NetworkMap segments={net?.segments ?? []} plan={plan} yards={yards} className="h-[520px] xl:sticky xl:top-20" />

        {!plan ? (
          <EmptyState icon={<Route />} title="No route planned yet" description="Choose a start, a destination and the cargo weight, then plan the route." />
        ) : (
          <div className="space-y-4">
            {plan.blockers.length ? (
              <Notice tone="destructive" title="This run can't be made">{plan.blockers}</Notice>
            ) : plan.needs_manual_review ? (
              <Notice tone="warning" title="Check before quoting">{plan.review_reasons}</Notice>
            ) : null}
            <Card>
              <CardContent className="pt-6">
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 2xl:grid-cols-5">
                  <Metric label="Distance" value={km(plan.total_distance_km)} />
                  <Metric label="Total time" value={hours(plan.total_hours)} />
                  <Metric label="Truck legs" value={plan.legs.length} />
                  <Metric label="Truck changes" value={plan.transfers.length} />
                  <Metric label="Price to quote" value={formatNPR(plan.cost?.final_price_npr)} />
                </dl>
              </CardContent>
            </Card>
            <Tabs defaultValue="chain">
              <TabsList>
                <TabsTrigger value="chain">Truck chain</TabsTrigger>
                <TabsTrigger value="check">Truck check</TabsTrigger>
                <TabsTrigger value="cost">Pricing</TabsTrigger>
              </TabsList>
              <TabsContent value="chain" className="space-y-4">
                {plan.legs.length ? (
                  <Card>
                    <CardHeader><CardTitle className="text-base">Truck per leg</CardTitle></CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2">
                      {plan.legs.map((leg) => (
                        <Field key={leg.sequence} label={`Leg ${leg.sequence}: ${leg.from_location_name} to ${leg.to_location_name}`}>
                          <Select value={overrides[leg.sequence] ?? AUTO} onValueChange={(v) => setLegTruck(leg.sequence, v)}>
                            <SelectTrigger className="h-10 w-full"><SelectValue /></SelectTrigger>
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
                <TransportChain plan={plan} />
              </TabsContent>
              <TabsContent value="check">
                <TruckCheck plan={plan} />
              </TabsContent>
              <TabsContent value="cost">
                <Card><CardContent className="pt-6"><PlanCost plan={plan} /></CardContent></Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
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
