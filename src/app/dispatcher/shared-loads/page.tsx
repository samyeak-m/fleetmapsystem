"use client";
import * as React from "react";
import { toast } from "sonner";
import { ChevronDown, Combine, Truck, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/misc";
import { NEPAL, TransportChain, km, planLine, roadsLayer, tonnes } from "@/features/haul/parts";
import { useBookSharedLoad, useHaulOrders, useNetwork, useSharedLoads } from "@/lib/api/haul-hooks";
import type { HaulOrder } from "@/lib/api/haul-types";
import { formatNPR, formatNumber } from "@/lib/formatting";
import type { SharedLoadPlan } from "@/lib/network/types";
import { cn } from "@/lib/utils";

const MAX_PAIRS = 15;
const keyOf = (p: [string, string]) => p.join("|");
const worthIt = (r?: SharedLoadPlan | null) => !!r?.feasible && r.saving_npr > 0;

export default function SharedLoadsPage() {
  const { data: orders, isLoading } = useHaulOrders();
  const { data: net } = useNetwork();
  const [custom, setCustom] = React.useState<[string, string] | null>(null);
  const [picked, setPicked] = React.useState<string | null>(null);

  const open = React.useMemo(() => (orders ?? []).filter((o) => o.status !== "delivered"), [orders]);
  const byId = React.useMemo(() => new Map(open.map((o) => [o.id, o])), [open]);
  const pairs = React.useMemo(() => {
    const auto = open
      .flatMap((x, i) => open.slice(i + 1).filter((y) => x.factory_id === y.factory_id && x.customer_id !== y.customer_id).map((y) => [x.id, y.id] as [string, string]))
      .slice(0, MAX_PAIRS);
    return custom && !auto.some((p) => keyOf(p) === keyOf(custom) || keyOf(p) === keyOf([custom[1], custom[0]])) ? [custom, ...auto] : auto;
  }, [open, custom]);
  const results = useSharedLoads(pairs);

  const rows = pairs
    .map((ids, i) => ({ key: keyOf(ids), ids, q: results[i] }))
    .sort((a, b) => Number(worthIt(b.q.data)) - Number(worthIt(a.q.data)) || Number(!!b.q.data?.feasible) - Number(!!a.q.data?.feasible) || (b.q.data?.saving_npr ?? -Infinity) - (a.q.data?.saving_npr ?? -Infinity));
  const done = rows.filter((r) => r.q.data || r.q.error).length;
  const worth = rows.filter((r) => worthIt(r.q.data)).length;
  const booked = (ids: [string, string]) => ids.map((id) => byId.get(id)).filter((o) => o?.delivery_id).map((o) => o!.order_number);
  const current =
    rows.find((r) => r.key === picked) ?? rows.find((r) => worthIt(r.q.data) && !booked(r.ids).length) ?? rows.find((r) => worthIt(r.q.data)) ?? rows.find((r) => r.q.data) ?? null;
  const plan = current?.q.data ?? null;
  const alreadyBooked = current ? booked(current.ids) : [];
  const booking = useBookSharedLoad();

  function book() {
    if (!current) return;
    booking.mutate(current.ids, {
      onSuccess: (made) => {
        toast.success(`Booked ${made.map((d) => d.delivery_number).join(" and ")} as a shared load.`);
        setPicked(null);
      },
      onError: (e) => toast.error(e.message),
    });
  }

  function compare(a: string, b: string) {
    const pair: [string, string] = [a, b];
    setCustom(pair);
    const existing = pairs.find((p) => keyOf(p) === keyOf(pair) || keyOf(p) === keyOf([b, a]));
    setPicked(keyOf(existing ?? pair));
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shared loads"
        action={
          current && worthIt(plan) && !alreadyBooked.length ? (
            <Button onClick={book} disabled={booking.isPending}>
              <Truck className="size-4" />
              {booking.isPending ? "Booking…" : `Book ${byId.get(current.ids[0])?.order_number} + ${byId.get(current.ids[1])?.order_number}`}
            </Button>
          ) : undefined
        }
        badge={
          orders ? (
            <span className="text-sm text-muted-foreground">
              {done < pairs.length ? `Checking ${formatNumber(pairs.length)} pairs` : `${formatNumber(worth)} of ${formatNumber(pairs.length)} pairs worth sharing`}
            </span>
          ) : undefined
        }
      />

      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:h-[min(40rem,calc(100dvh-10.5rem))] lg:min-h-[30rem] lg:flex-row">
        <aside className="order-2 flex min-h-0 flex-col border-border lg:order-1 lg:w-[25rem] lg:shrink-0 lg:border-r">
          <p className="border-b border-border px-4 py-3 text-sm font-medium">Same factory, different clients</p>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {isLoading ? (
              <div className="space-y-2 p-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
            ) : rows.length ? (
              <ul className="divide-y divide-border">
                {rows.map((r) => (
                  <PairRow key={r.key} a={byId.get(r.ids[0])} b={byId.get(r.ids[1])} q={r.q} on={r.key === current?.key} onPick={() => setPicked(r.key)} />
                ))}
              </ul>
            ) : (
              <EmptyState icon={<Combine />} title="No two open orders share a factory" className="m-3" />
            )}
          </div>
          <CompareOther orders={open} onCompare={compare} />
        </aside>

        <div className="order-1 h-80 min-w-0 lg:order-2 lg:h-auto lg:flex-1">
          <SharedMap plan={plan} roads={net?.segments} />
        </div>
      </div>

      {!current ? null : current.q.isPending ? (
        <Skeleton className="h-60 rounded-xl" />
      ) : current.q.error ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{current.q.error.message}</p>
      ) : plan ? (
        <>
          {worthIt(plan) && alreadyBooked.length ? (
            <p role="status" className="rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
              {alreadyBooked.join(" and ")} {alreadyBooked.length > 1 ? "already have deliveries" : "already has a delivery"}. Only orders without one can be booked as a shared load.
            </p>
          ) : null}
          <PairDetail r={plan} />
        </>
      ) : null}
    </div>
  );
}

function PairRow({
  a,
  b,
  q,
  on,
  onPick,
}: {
  a?: HaulOrder;
  b?: HaulOrder;
  q: { data?: SharedLoadPlan; isPending: boolean; error: Error | null };
  on: boolean;
  onPick: () => void;
}) {
  const r = q.data;
  return (
    <li>
      <button
        type="button"
        aria-pressed={on}
        onClick={onPick}
        className={cn(
          "flex w-full items-start gap-3 border-l-2 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          on ? "border-l-primary bg-primary/5" : "border-l-transparent hover:bg-muted/60",
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-sm font-medium">
            {a?.order_number} + {b?.order_number}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {a?.customer_name} and {b?.customer_name}
          </span>
          {r?.feasible ? (
            <span className="block text-xs text-muted-foreground">
              Share {km(r.shared_distance_km)} to {r.split_location_name}
            </span>
          ) : null}
        </span>
        <span className="shrink-0 text-right">
          {q.isPending ? (
            <Skeleton className="h-4 w-20" />
          ) : worthIt(r) ? (
            <>
              <span className="block font-mono text-sm font-medium text-success">{formatNPR(r!.saving_npr)}</span>
              <span className="block text-xs text-muted-foreground">{formatNumber(r!.saving_percent, 1)}% saved</span>
            </>
          ) : r?.feasible ? (
            <>
              <span className="block font-mono text-sm font-medium text-destructive">{formatNPR(-r.saving_npr)} more</span>
              <span className="block text-xs text-muted-foreground">Not worth it</span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">{q.error ? "Couldn't check" : "Not worth it"}</span>
          )}
        </span>
      </button>
    </li>
  );
}

function CompareOther({ orders, onCompare }: { orders: HaulOrder[]; onCompare: (a: string, b: string) => void }) {
  const [a, setA] = React.useState("");
  const [b, setB] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const label = (o: HaulOrder) => `${o.order_number}: ${o.customer_name}, ${tonnes(o.total_weight_kg)}`;
  return (
    <details className="group border-t border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        Compare any two orders
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <form
        noValidate
        className="space-y-3 px-4 pb-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!a || !b) return setError("Choose two orders.");
          if (a === b) return setError("Choose two different orders.");
          setError(null);
          onCompare(a, b);
        }}
      >
        {([["First order", a, setA], ["Second order", b, setB]] as const).map(([text, value, set]) => (
          <div key={text} className="grid gap-1.5">
            <Label>{text}</Label>
            <Select value={value} onValueChange={(v) => { set(v); setError(null); }}>
              <SelectTrigger className="h-9 w-full" aria-label={text}><SelectValue placeholder="Choose an order" /></SelectTrigger>
              <SelectContent>{orders.map((o) => <SelectItem key={o.id} value={o.id}>{label(o)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        ))}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" className="w-full">
          <Combine className="size-4" />
          Compare
        </Button>
      </form>
    </details>
  );
}

function SharedMap({ plan, roads }: { plan: SharedLoadPlan | null; roads?: Parameters<typeof roadsLayer>[0] }) {
  const layer = React.useMemo(() => (roads ? roadsLayer(roads) : null), [roads]);
  const route = React.useMemo<GeoJSON.MultiLineString | null>(() => {
    const lines = [plan?.shared_plan, ...(plan?.onward_plans.map((o) => o.plan) ?? [])].map(planLine).filter((l): l is GeoJSON.LineString => !!l);
    return lines.length ? { type: "MultiLineString", coordinates: lines.map((l) => l.coordinates) } : null;
  }, [plan]);
  const markers = React.useMemo<MapMarker[]>(() => {
    const sp = plan?.shared_plan;
    if (!sp?.from_location || !sp.to_location) return [];
    const out: MapMarker[] = [
      { id: "from", lat: sp.from_location.latitude, lng: sp.from_location.longitude, label: `Loading point: ${sp.from_location.name}`, kind: "pickup" },
      { id: "split", lat: sp.to_location.latitude, lng: sp.to_location.longitude, label: `Loads split at ${sp.to_location.name}`, kind: "exchange" },
    ];
    for (const o of plan?.onward_plans ?? []) {
      const to = o.plan?.to_location;
      if (to) out.push({ id: o.customer_id, lat: to.latitude, lng: to.longitude, label: `${o.customer_name}: ${to.name}`, kind: "destination" });
    }
    return out;
  }, [plan]);
  return (
    <MapCanvas
      center={NEPAL.center}
      zoom={NEPAL.zoom}
      roads={layer}
      roadsOnRoute={!!route}
      route={route}
      routeLabel="Shared run, then each client's own leg"
      markers={markers}
      fitRoads
      className="size-full"
    />
  );
}

function PairDetail({ r }: { r: SharedLoadPlan }) {
  if (!r.feasible) {
    return (
      <div role="status" className="rounded-xl border border-warning/30 bg-warning/8 p-4 text-sm">
        <p className="flex items-center gap-2 font-semibold"><TriangleAlert className="size-4" />Not worth sharing</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">{[...r.blockers, ...r.notes].map((x) => <li key={x}>{x}</li>)}</ul>
        {r.alone_total_npr ? <p className="mt-2">Separately the two runs cost {formatNPR(r.alone_total_npr)}.</p> : null}
      </div>
    );
  }
  const costlier = r.saving_npr <= 0;
  const chains = [
    ...(r.shared_plan ? [{ key: "shared", title: `Together to ${r.split_location_name}`, plan: r.shared_plan, empty: "" }] : []),
    ...r.onward_plans.map((o) => ({
      key: o.customer_id,
      title: `${o.customer_name}: onward`,
      plan: o.drops_at_split ? null : o.plan,
      empty: o.drops_at_split ? "Unloads at the split point. No onward leg." : "No onward plan.",
    })),
  ];
  return (
    <div className="space-y-4">
      {costlier ? (
        <div role="status" className="rounded-xl border border-warning/30 bg-warning/8 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold"><TriangleAlert className="size-4" />Sharing costs more than sending each load alone</p>
          <p className="mt-1 text-muted-foreground">The trucks can make this run, but the figures below are what it would cost, not a recommendation.</p>
        </div>
      ) : null}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-xs lg:grid-cols-4">
        {[
          costlier
            ? ["Extra cost", formatNPR(-r.saving_npr), `${formatNumber(-r.saving_percent, 1)}% more than running separately`]
            : ["Saving", formatNPR(r.saving_npr), `${formatNumber(r.saving_percent, 1)}% off running separately`],
          ["Truck runs saved", formatNumber(r.trips_saved), "On the shared stretch"],
          ["Shared stretch", km(r.shared_distance_km), `${r.from_location_name} to ${r.split_location_name}`],
          ["Combined load", tonnes(r.combined_weight_kg), `Split handling ${formatNPR(r.split_handling_npr)}`],
        ].map(([label, value, note]) => (
          <div key={label} className="bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold">{value}</dd>
            <dd className="text-xs text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>

      {r.notes.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul> : null}

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-border py-3.5"><CardTitle className="text-base">Who pays what</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table className="min-w-[44rem]">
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
                  <TableCell className={cn("text-right font-mono", s.saving_npr > 0 ? "text-success" : "text-destructive")}>{formatNPR(s.saving_npr)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        {chains.map((c) => (
          <StickyIfFits key={c.key}>
            <Card className="gap-0 py-0">
              <CardHeader className="border-b border-border py-3.5"><CardTitle className="text-base">{c.title}</CardTitle></CardHeader>
              <CardContent className="py-4">
                {c.plan ? <TransportChain plan={c.plan} /> : <p className="text-sm text-muted-foreground">{c.empty}</p>}
              </CardContent>
            </Card>
          </StickyIfFits>
        ))}
      </div>
    </div>
  );
}

/** Pinned below the header only while it fits on screen; a taller card scrolls with the page. */
function StickyIfFits({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [fits, setFits] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setFits(el.offsetHeight <= window.innerHeight - 96);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    window.addEventListener("resize", check);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", check);
    };
  }, []);
  return (
    <div ref={ref} className={cn(fits && "xl:sticky xl:top-20")}>
      {children}
    </div>
  );
}
