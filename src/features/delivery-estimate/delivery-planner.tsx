"use client";
import * as React from "react";
import { toast } from "sonner";
import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import { ClipboardList, LocateFixed, MapPin, Undo2, X, Plus, Route, Trash2, TriangleAlert, Truck, Warehouse as WarehouseIcon } from "lucide-react";
import type { DeliveryEstimate, LatLng, Product, Warehouse } from "@/types";
import { MapCanvas, type MapMarker, type RouteChoice } from "@/components/maps/map";
import { placeName, routeOnRoads, routeOptions, VALLEY_CENTER, type RouteOption } from "@/mocks/geo";
import { MAX_VIA, insertVia } from "@/lib/logistics/via";
import { conditionsAlong } from "@/lib/logistics/route-roads";
import { useOrder, useProducts, useSettings, useWarehouses, useCalculateDeliveries } from "@/lib/api/hooks";
import { JOBS } from "@/features/driver/jobs";
import { orderSite, useSources, type Sources } from "@/features/delivery-estimate/use-sources";
import { sameItem } from "@/lib/logistics/source";
import { useAllRoads } from "@/features/haul/parts";
import { ALT_ROUTE_COLOR, ROUTE_COLORS } from "@/components/maps/route-colors";
import type { DeliveryResult } from "@/lib/api/types";
import { combineCargo, type CargoLine } from "@/lib/logistics/cargo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VehicleEstimateCard } from "@/components/logistics/vehicle-estimate-card";
import { PriceNotice } from "@/components/logistics/price-notice";
import { EmptyState } from "@/components/common/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceKm, formatDuration, formatNPR, formatNumber, unitLabel } from "@/lib/formatting";
import { cn } from "@/lib/utils";

const MAX_LINES = 10;

type Line = { key: number; productId: string; qty: string; pinned?: string };
type Chosen = { key: number; productId: string; qty: number; product?: Product };
type Pickup = { warehouseId: string; warehouse?: Warehouse; lines: CargoLine[] };
const optionData = (rs: UseQueryResult<RouteOption[]>[]) => rs.map((r) => r.data ?? null);

type Lines = GeoJSON.MultiLineString | null;
const multi = (coordinates: GeoJSON.Position[][]): Lines => (coordinates.length ? { type: "MultiLineString", coordinates } : null);

const routeId = (wid: string, k: number) => `${wid}|${k}`;

/** The chosen route of each run in colour, and the routes passed over for the dashed layer. */
function splitRoutes(results: DeliveryResult[] | undefined, options: (RouteOption[] | null)[], runIds: string, picks: string): [Lines, RouteChoice[]] {
  if (results) return [multi(results.map((r) => r.route.geometry.coordinates)), []];
  const wids = runIds.split(",");
  const index = picks ? picks.split(",").map(Number) : [];
  const chosen: GeoJSON.Position[][] = [];
  const others: RouteChoice[] = [];
  options.forEach((os, i) => {
    if (!os) return;
    const pick = os[index[i]] ?? os[0];
    os.forEach((o, k) => (o === pick ? chosen.push(o.route.geometry.coordinates) : others.push({ id: routeId(wids[i], k), line: o.route.geometry.coordinates })));
  });
  return [multi(chosen), others];
}

function groupByPickup(lines: CargoLine[], warehouses: Warehouse[] = []): Pickup[] {
  const groups = new Map<string, CargoLine[]>();
  for (const l of lines) groups.set(l.product.warehouseId, [...(groups.get(l.product.warehouseId) ?? []), l]);
  return [...groups].map(([warehouseId, ls]) => ({ warehouseId, warehouse: warehouses.find((w) => w.id === warehouseId), lines: ls }));
}

function SourcePicker({
  sources,
  current,
  warehouses,
  hasSite,
  onPick,
}: {
  sources: Sources;
  current?: string;
  warehouses?: Warehouse[];
  hasSite: boolean;
  onPick: (id: string | undefined) => void;
}) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-xs font-medium">Load from</legend>
      {sources.options.map((o, k) => {
        const w = warehouses?.find((x) => x.id === o.product.warehouseId);
        const active = o.product.id === current;
        const pending = sources.loading && o.distanceKm == null;
        return (
          <button
            key={o.product.id}
            type="button"
            aria-pressed={active}
            onClick={() => onPick(k === 0 ? undefined : o.product.id)}
            className={cn(
              "grid gap-0.5 rounded-md border px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              active ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
            )}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate font-medium" title={w?.name ?? o.product.warehouseName}>{w?.name ?? o.product.warehouseName}</span>
              {k === 0 && o.total != null ? <span className="shrink-0 text-success">Cheapest</span> : null}
            </span>
            <span className="flex items-baseline justify-between gap-2 text-muted-foreground">
              <span className="truncate">
                {w?.district ?? "Unknown district"}
                {o.distanceKm != null ? `, ${formatDistanceKm(o.distanceKm)}` : ""}
              </span>
              <span className="shrink-0 font-mono font-medium text-foreground">
                {pending
                  ? "Calculating…"
                  : o.total != null
                    ? formatNPR(o.total)
                    : o.material == null
                      ? "Price on request"
                      : !hasSite
                        ? formatNPR(o.material)
                        : "No vehicle fits"}
              </span>
            </span>
            {o.material != null && o.delivery != null ? (
              <span className="text-muted-foreground">
                Material {formatNumber(o.material)}, delivery {formatNumber(o.delivery)}
              </span>
            ) : null}
          </button>
        );
      })}
      {!hasSite ? <p className="text-xs text-muted-foreground">Drop a pin on the site to compare delivered cost.</p> : null}
    </fieldset>
  );
}

export function DeliveryPlanner({
  product: fixedProduct,
  orderCode,
  editableRoute = false,
}: {
  product?: Product;
  orderCode?: string;
  /** Dispatch only: preview the road route and steer it around blockages nobody has reported yet. */
  editableRoute?: boolean;
}) {
  const { data: productList } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();
  const calc = useCalculateDeliveries();

  const products = productList?.items ?? [];
  const [lines, setLines] = React.useState<Line[]>([{ key: 0, productId: fixedProduct?.id ?? "", qty: String(fixedProduct?.minOrderQty ?? 1) }]);
  const roads = useAllRoads();
  const [destination, setDestination] = React.useState<(LatLng & { label: string }) | null>(null);
  const [located, setLocated] = React.useState<LatLng | null>(null);
  const [locating, setLocating] = React.useState(false);
  const { data: settings } = useSettings();
  const orderQuery = useOrder(orderCode);
  const order = orderQuery.data;
  const [seeded, setSeeded] = React.useState(false);
  const orderProduct = order ? productList?.items.find((p) => sameItem(p, { name: order.productName, supplierName: order.supplierName })) : undefined;
  if (order && productList && !seeded) {
    setSeeded(true);
    setLines([{ key: 0, productId: orderProduct?.id ?? "", qty: String(order.quantity) }]);
    setDestination(orderSite(order));
  }
  const siteIsApproximate = !!order && !JOBS.some((j) => j.id === order.code);
  const [returnChoice, setReturnTrip] = React.useState<boolean | null>(null);
  const returnTrip = returnChoice ?? settings?.returnTripDefault ?? true;
  const [roadsChoice, setRoadsChoice] = React.useState<boolean | null>(null);

  const productOf = (id: string) => (fixedProduct?.id === id ? fixedProduct : products.find((p) => p.id === id));
  const sources = useSources(
    lines.map((l) => ({ product: productOf(l.productId), qty: Number(l.qty) })),
    destination,
    returnTrip,
  );
  const sourcing = sources.some((s) => s.loading);
  const chosen: Chosen[] = lines.map((l, i) => ({
    ...l,
    qty: l.qty.trim() ? Number(l.qty) : NaN,
    product: sources[i].options.find((o) => o.product.id === l.pinned)?.product ?? sources[i].options[0]?.product ?? productOf(l.productId),
  }));
  const ready = chosen.filter((l): l is Chosen & CargoLine => !!l.product && l.qty > 0);
  const pickups = groupByPickup(ready, warehouses);
  const optionsFor = (i: number) =>
    products.filter((p, k) => products.findIndex((q) => sameItem(q, p)) === k && !chosen.some((l, j) => j !== i && l.product && sameItem(l.product, p)));

  const patchLine = (key: number, patch: Partial<Line>) => {
    calc.reset();
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };
  const addLine = () => {
    calc.reset();
    setLines((ls) => [...ls, { key: Math.max(...ls.map((l) => l.key)) + 1, productId: "", qty: "" }]);
  };
  const removeLine = (key: number) => {
    calc.reset();
    setLines((ls) => ls.filter((l) => l.key !== key));
  };
  const results = calc.data;
  const [via, setVia] = React.useState<Record<string, LatLng[]>>({});
  const [choice, setChoice] = React.useState<Record<string, number>>({});
  const [editing, setEditing] = React.useState<string | null>(null);
  const destinationLocked = !!order;
  const runs = editableRoute && destination ? pickups.filter((p): p is Pickup & { warehouse: Warehouse } => !!p.warehouse) : [];
  const runIds = runs.map((r) => r.warehouseId).join(",");
  const editingRun = runs.find((r) => r.warehouseId === editing);
  const options = useQueries({
    queries: runs.map((r) => {
      const pts = via[r.warehouseId] ?? [];
      return {
        queryKey: ["route-options", r.warehouse.lat, r.warehouse.lng, destination?.lat, destination?.lng, pts],
        queryFn: async (): Promise<RouteOption[]> =>
          pts.length ? [{ via: pts, route: await routeOnRoads(r.warehouse, destination!, pts) }] : routeOptions(r.warehouse, destination!),
        staleTime: Infinity,
      };
    }),
    combine: optionData,
  });
  const pickedOf = (os: RouteOption[] | null, wid: string) => (os ? (os[choice[wid] ?? 0] ?? os[0]) : null);
  const viaFor = (wid: string) => {
    const i = runIds.split(",").indexOf(wid);
    return pickedOf(options[i] ?? null, wid)?.via ?? via[wid] ?? [];
  };
  // Planning only shows roads on the route, so they stay on; elsewhere a calculated route hides the network until turned back on.
  const showRoads = roadsChoice ?? (editableRoute || !results);
  const pickupIds = chosen.map((l) => l.product?.warehouseId ?? "").join(",");

  const markers: MapMarker[] = React.useMemo(() => {
    const picked = pickupIds.split(",");
    const shown = (warehouses ?? []).filter((w) => (!results && !editableRoute) || picked.includes(w.id));
    const list: MapMarker[] = shown.map((w) => ({
      id: w.id,
      lng: w.lng,
      lat: w.lat,
      label: w.name,
      kind: picked.includes(w.id) ? ("pickup" as const) : ("warehouse" as const),
    }));
    if (destination) list.push({ id: "dest", ...destination, kind: "destination" });
    for (const [wid, pts] of Object.entries(via)) {
      pts.forEach((p, i) => list.push({ id: `via-${wid}-${i}`, ...p, label: `Route point ${i + 1}`, kind: "via" }));
    }
    return list;
    // eslint-disable-next-line react-hooks/preserve-manual-memoization
  }, [results, editableRoute, warehouses, pickupIds, destination, via]);

  const picks = runs.map((r) => choice[r.warehouseId] ?? 0).join(",");
  // React Compiler is off here; without this memo the map re-fits and re-animates the route on every keystroke.
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const [routes, alternatives] = React.useMemo(() => splitRoutes(results, options, runIds, picks), [results, options, runIds, picks]);
  const [hovered, setHovered] = React.useState<string | null>(null);
  const mapRoads = React.useMemo(
    () => (editableRoute ? conditionsAlong([...(routes?.coordinates ?? []), ...alternatives.map((a) => a.line)], roads) : roads),
    [editableRoute, roads, routes, alternatives],
  );

  const setRunVia = (wid: string, pts: LatLng[]) => {
    calc.reset();
    setVia((v) => ({ ...v, [wid]: pts }));
  };
  const chooseRoute = (wid: string, i: number) => {
    calc.reset();
    setChoice((c) => ({ ...c, [wid]: i }));
  };
  const chooseRouteById = (id: string) => {
    const [wid, k] = id.split("|");
    chooseRoute(wid, Number(k));
    setHovered(null);
  };

  function onPick(p: LatLng) {
    if (editingRun && destination) {
      const wid = editingRun.warehouseId;
      const base = via[wid]?.length ? via[wid] : viaFor(wid);
      if (base.length >= MAX_VIA) {
        toast.error(`A route can pass at most ${MAX_VIA} points. Remove one first.`);
        return;
      }
      setRunVia(wid, insertVia(editingRun.warehouse, base, destination, p));
      return;
    }
    if (destinationLocked) {
      toast.info("The delivery site comes from the order. Use Edit route to change the path.");
      return;
    }
    calc.reset();
    setRoadsChoice(null);
    setDestination({ ...p, label: "Dropped pin" });
    placeName(p).then((label) =>
      setDestination((d) => (d && d.lat === p.lat && d.lng === p.lng ? { ...d, label } : d)),
    );
  }

  function locateMe() {
    if (!navigator.geolocation) {
      toast.error("This browser can't share your location. Click the map instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const p = { lat: coords.latitude, lng: coords.longitude };
        setLocated(p);
        onPick(p);
      },
      (err) => {
        setLocating(false);
        toast.error(
          err.code === err.PERMISSION_DENIED
            ? "Location access was blocked. Allow it in your browser, or click the map instead."
            : "Couldn't find your location. Click the map instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function onCalculate() {
    if (chosen.some((l) => !l.product)) {
      toast.error("Choose a product on every line, or remove the empty line.");
      return;
    }
    const blank = chosen.find((l) => !Number.isFinite(l.qty));
    if (blank) {
      toast.error(`Enter a quantity for ${blank.product!.name}.`);
      return;
    }
    const short = chosen.find((l) => l.qty < l.product!.minOrderQty);
    if (short) {
      toast.error(`Minimum order for ${short.product!.name} is ${short.product!.minOrderQty} ${unitLabel(short.product!.unit)}.`);
      return;
    }
    if (!destination) {
      toast.error("Click the map to drop a pin on your site.");
      return;
    }
    const lost = pickups.find((p) => !p.warehouse);
    if (lost) {
      toast.error(`We can't find where ${lost.lines[0].product.name} is collected from. Remove it and try again.`);
      return;
    }
    setRoadsChoice(null);
    calc.mutate(
      pickups.map(({ warehouse, lines: ls }) => ({
        origin: { lat: warehouse!.lat, lng: warehouse!.lng },
        originLabel: warehouse!.name,
        destination: { lat: destination.lat, lng: destination.lng },
        destinationLabel: destination.label,
        cargo: combineCargo(ls),
        returnTrip,
        ...(editableRoute && viaFor(warehouse!.id).length ? { via: viaFor(warehouse!.id) } : {}),
      })),
      { onError: (e) => toast.error(e.message) },
    );
  }

  function onRequestQuotation(e: DeliveryEstimate) {
    const code = `QTN-${Math.floor(5000 + Math.random() * 4000)}`;
    toast.success(`Quotation requested — ${code}`, {
      description: `${e.vehicleLabel} · we'll confirm availability and the final price.`,
    });
  }

  const cargo = ready.length ? combineCargo(ready) : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      {/* Inputs */}
      <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)] lg:self-start lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {orderCode ? (
          <section role="status" className="flex gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm shadow-xs">
            <ClipboardList className="mt-0.5 size-4 shrink-0 text-primary" />
            {orderQuery.isLoading ? (
              <p className="text-muted-foreground">Loading order {orderCode}…</p>
            ) : !order ? (
              <p className="text-muted-foreground">Order {orderCode} was not found. Plan the delivery from scratch below.</p>
            ) : (
              <div className="min-w-0 space-y-1">
                <p className="font-medium">
                  <span className="font-mono">{order.code}</span>: {order.productName}, {formatNumber(order.quantity)} {unitLabel(order.unit)} to {order.destinationDistrict}
                </p>
                {productList && !orderProduct ? <p className="text-xs text-destructive">This product is no longer listed. Choose a replacement below.</p> : null}
                {siteIsApproximate ? <p className="text-xs text-muted-foreground">The order has no exact site, so the route ends at the district centre.</p> : null}
              </div>
            )}
          </section>
        ) : null}
        <div className="rounded-xl border border-border bg-card shadow-xs">
          <h2 className="border-b border-border px-5 py-3.5 font-sans text-base font-semibold">Delivery details</h2>

          <div className="grid grid-cols-1 gap-5 p-5">
            <div className="grid gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <Label>Products</Label>
              </div>
              {chosen.map((l, i) => {
                const locked = i === 0 && !!fixedProduct;
                const unit = l.product ? unitLabel(l.product.unit) : "unit";
                const tooFew = !!l.product && l.qty < l.product.minOrderQty;
                return (
                  <div key={l.key} className="grid gap-2 rounded-md border border-border p-3">
                    <div className="flex items-center gap-2">
                      {locked ? (
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="truncate font-medium">{fixedProduct.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{fixedProduct.supplierName}</p>
                        </div>
                      ) : (
                        <Select value={products.find((q) => l.product && sameItem(q, l.product))?.id ?? l.productId} onValueChange={(v) => patchLine(l.key, { productId: v, qty: String(productOf(v)?.minOrderQty ?? 1), pinned: undefined })}>
                          <SelectTrigger className="h-11 min-w-0 flex-1" aria-label={`Product ${i + 1}`}><SelectValue placeholder="Choose a product" /></SelectTrigger>
                          <SelectContent>
                            {optionsFor(i).map((p) => (
                              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {lines.length > 1 && !locked ? (
                        <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0" onClick={() => removeLine(l.key)} aria-label={`Remove product ${i + 1}`}>
                          <Trash2 className="size-4" />
                        </Button>
                      ) : null}
                    </div>
                    <div className="relative">
                      <Input
                        type="number"
                        aria-label={`Quantity for product ${i + 1}`}
                        aria-invalid={tooFew || undefined}
                        min={l.product?.minOrderQty ?? 1}
                        value={lines[i].qty}
                        onChange={(e) => patchLine(l.key, { qty: e.target.value })}
                        className="h-11 pr-16"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{unit}</span>
                    </div>
                    {l.product ? (
                      <p className={cn("text-xs", tooFew ? "text-destructive" : "text-muted-foreground")}>Min. order {l.product.minOrderQty} {unit}</p>
                    ) : null}
                    {sources[i].options.length > 1 ? (
                      <SourcePicker
                        sources={sources[i]}
                        current={l.product?.id}
                        warehouses={warehouses}
                        hasSite={!!destination}
                        onPick={(id) => patchLine(l.key, { pinned: id })}
                      />
                    ) : null}
                  </div>
                );
              })}
              <Button type="button" variant="outline" onClick={addLine} disabled={!chosen[0].product || lines.length >= MAX_LINES || !optionsFor(lines.length).length}>
                <Plus className="size-4" />Add product
              </Button>
            </div>

            <div className="grid min-w-0 gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <Label>Deliver to</Label>
                {destination && !destinationLocked ? <span className="text-xs text-muted-foreground">Click the map to move it</span> : null}
              </div>
              <div
                className={cn(
                  "flex min-h-11 min-w-0 items-center gap-2.5 rounded-md border py-1.5 pl-3 pr-1.5 text-sm",
                  destination ? "border-border" : "border-dashed border-primary/50 bg-primary/5",
                )}
              >
                <MapPin className="size-4 shrink-0 text-primary" />
                {destination ? (
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium" title={destination.label}>{destination.label}</span>
                    <span className="block text-xs tabular-nums text-muted-foreground">
                      {destination.lat.toFixed(5)}, {destination.lng.toFixed(5)}
                    </span>
                  </span>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">Drop a pin on the map</span>
                )}
                {destinationLocked ? null : (
                <button
                  type="button"
                  onClick={locateMe}
                  disabled={locating}
                  title="Use my current location"
                  aria-label="Use my current location"
                  className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 rounded-md bg-muted px-2 text-xs font-medium transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <LocateFixed className={cn("size-3.5", locating && "animate-pulse")} />
                  {destination ? null : locating ? "Locating…" : "My location"}
                </button>
                )}
              </div>
            </div>

            {runs.length ? (
              <div className="grid min-w-0 gap-2">
                <Label>Route</Label>
                {runs.map((r, i) => {
                  const pts = via[r.warehouseId] ?? [];
                  const os = options[i];
                  const pick = pickedOf(os, r.warehouseId);
                  const isEditing = editingRun === r;
                  const fastest = os?.[0]?.route.distanceKm ?? 0;
                  return (
                    <div key={r.warehouseId} className={cn("min-w-0 rounded-md border p-3 text-sm", isEditing ? "border-primary bg-primary/5" : "border-border")}>
                      <div className="flex min-w-0 items-center gap-2">
                        {runs.length > 1 ? <RunChip n={i + 1} /> : null}
                        <span className="min-w-0 flex-1 truncate font-medium" title={r.warehouse.name}>
                          From {r.warehouse.name}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant={isEditing ? "default" : "outline"}
                          aria-pressed={isEditing}
                          onClick={() => setEditing(isEditing ? null : r.warehouseId)}
                          className="shrink-0"
                        >
                          {isEditing ? "Done" : "Edit route"}
                        </Button>
                      </div>

                      {!os ? (
                        <p className="mt-2 text-xs text-muted-foreground">Finding routes…</p>
                      ) : pts.length ? (
                        <ol className="mt-2 grid gap-1 border-t border-border pt-2">
                          <li className="pb-1 text-xs font-medium">
                            Custom route, {formatDistanceKm(pick?.route.distanceKm)}, through {pts.length} point{pts.length === 1 ? "" : "s"}
                          </li>
                          {pts.map((p, j) => (
                            <li key={`${p.lat},${p.lng}`} className="flex items-center gap-2 text-xs">
                              <span className="min-w-0 flex-1 tabular-nums text-muted-foreground">
                                Point {j + 1}: {p.lat.toFixed(4)}, {p.lng.toFixed(4)}
                              </span>
                              <button
                                type="button"
                                aria-label={`Remove route point ${j + 1}`}
                                onClick={() => setRunVia(r.warehouseId, pts.filter((_, k) => k !== j))}
                                className="grid size-6 place-items-center rounded text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                              >
                                <X className="size-3.5" />
                              </button>
                            </li>
                          ))}
                          <li>
                            <button type="button" onClick={() => setRunVia(r.warehouseId, [])} className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                              <Undo2 className="size-3.5" />
                              Back to the suggested routes
                            </button>
                          </li>
                        </ol>
                      ) : (
                        <fieldset className="mt-2 grid gap-1.5">
                          <legend className="sr-only">Route from {r.warehouse.name}</legend>
                          {os.map((o, k) => {
                            const selected = o === pick;
                            const extra = o.route.distanceKm - fastest;
                            const id = routeId(r.warehouseId, k);
                            return (
                              <label
                                key={k}
                                onMouseEnter={() => setHovered(selected ? null : id)}
                                onMouseLeave={() => setHovered(null)}
                                className={cn(
                                  "flex cursor-pointer items-center gap-2.5 rounded-md border px-2.5 py-2 transition-colors",
                                  selected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/60",
                                )}
                              >
                                <input
                                  type="radio"
                                  name={`route-${r.warehouseId}`}
                                  checked={selected}
                                  onChange={() => chooseRoute(r.warehouseId, k)}
                                  className="size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-muted-foreground/60 bg-card transition-[background-color,border-color,box-shadow] checked:border-primary checked:bg-primary checked:shadow-[inset_0_0_0_3px_var(--card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                />
                                <span className={cn("min-w-0 flex-1", selected ? "font-semibold" : "font-medium")}>{k === 0 ? "Suggested" : `Alternative ${k}`}</span>
                                {selected ? null : (
                                  <span
                                    aria-hidden
                                    title="Drawn on the map as a blue line"
                                    className={cn("h-0 w-5 shrink-0 border-t-[3px]", hovered === id ? "border-solid" : "border-dashed")}
                                    style={{ borderColor: ALT_ROUTE_COLOR }}
                                  />
                                )}
                                <span className={cn("shrink-0 text-xs tabular-nums", selected ? "font-medium text-foreground" : "text-muted-foreground")}>
                                  {formatDistanceKm(o.route.distanceKm)}
                                  {k > 0 && extra > 0 ? `, +${formatDistanceKm(extra)}` : ""}
                                </span>
                              </label>
                            );
                          })}
                          {os.length === 1 ? <p className="text-xs text-muted-foreground">No other road found. Use Edit route to steer it.</p> : null}
                        </fieldset>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}

            <label className="flex h-11 items-center justify-between gap-3 rounded-md border border-border px-3">
              <span className="text-sm">Include empty return trip</span>
              <Switch checked={returnTrip} onCheckedChange={setReturnTrip} />
            </label>
          </div>

          <div className="border-t border-border p-5 pt-4">
            <Button onClick={onCalculate} disabled={!chosen[0].product || calc.isPending || sourcing} className="h-11 w-full">
              {calc.isPending ? "Calculating…" : sourcing ? "Comparing warehouses…" : "Calculate delivery"}
            </Button>
          </div>
        </div>

        {pickups.length ? (
          <div className="rounded-xl border border-border bg-card text-sm shadow-xs">
            <ol className="grid gap-4 p-5">
              {pickups.map((p, i) => (
                <li key={p.warehouseId} className="relative flex gap-3 after:absolute after:-bottom-3 after:left-[11px] after:top-7 after:border-l-2 after:border-dashed after:border-border">
                  {pickups.length > 1 ? (
                    <RunChip n={i + 1} />
                  ) : (
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success/10 text-success"><WarehouseIcon className="size-3.5" /></span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{pickups.length > 1 ? `Pickup ${i + 1}` : "Pickup"}</p>
                    <p className="font-medium">{p.warehouse?.name ?? "Unknown pickup"}</p>
                    <p className="text-xs text-muted-foreground">
                      {pickups.length > 1 ? p.lines.map((l) => l.product.name).join(", ") : p.warehouse?.district}
                    </p>
                  </div>
                </li>
              ))}
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><MapPin className="size-3.5" /></span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Destination</p>
                  <p className={cn("font-medium", !destination && "text-muted-foreground")}>{destination?.label ?? "Not set, click the map"}</p>
                </div>
              </li>
            </ol>
            {cargo ? (
              <p className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-muted-foreground">
                {cargo.weightKg != null ? (
                  <>
                    {ready.length > 1 ? `Estimated weight, ${ready.length} products` : "Estimated cargo weight"}
                    <span className="font-mono text-sm font-semibold text-foreground">{cargo.weightKg.toLocaleString("en-IN")} kg</span>
                  </>
                ) : (
                  "Cargo weight unknown for this unit. Payload is shown as a review item, never assumed to pass."
                )}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Map + results */}
      <div className="flex flex-col gap-4">
        <div className="relative h-[440px] overflow-hidden rounded-lg border border-border shadow-xs">
          <MapCanvas
            center={VALLEY_CENTER}
            markers={markers}
            route={routes}
            alternatives={alternatives}
            highlight={hovered}
            onHoverAlternative={setHovered}
            onChooseAlternative={editingRun ? undefined : chooseRouteById}
            roads={mapRoads}
            roadsOnRoute={editableRoute}
            showRoads={showRoads}
            onPick={onPick}
            focus={located}
            className="size-full"
          />
          {!destination ? (
            <span className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-graphite/90 px-3.5 py-1.5 text-xs font-medium text-white shadow-float">
              Click the map to set your delivery site
            </span>
          ) : editingRun ? (
            <span className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground shadow-float">
              Click where the truck should pass, for example around a blocked road
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setRoadsChoice(!showRoads)}
            className={cn(
              "absolute left-3 top-3 z-10 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium shadow-sm backdrop-blur",
              showRoads ? "bg-card text-foreground" : "bg-card/70 text-muted-foreground",
            )}
          >
            Road conditions {showRoads ? "on" : "off"}
          </button>
        </div>

        {results ? (
          <>
            <PriceNotice />
            {results.length > 1 ? (
              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                <div className="border-b border-border px-5 py-4">
                  <p className="font-semibold">Your products come from {results.length} places</p>
                  <p className="text-sm text-muted-foreground">Each is its own truck run to your site, with its own route and price.</p>
                </div>
                <ul className="divide-y divide-border">
                  {results.map((r, i) => (
                    <li key={pickups[i]?.warehouseId ?? i}>
                      <a href={`#run-${i + 1}`} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-muted/50">
                        <RunChip n={i + 1} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{pickups[i]?.warehouse?.name ?? "Pickup"}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {formatDistanceKm(r.route.distanceKm)}, {pickups[i]?.lines.map((l) => l.product.name).join(", ")}
                          </span>
                        </span>
                        <span className="whitespace-nowrap font-mono font-semibold">{r.estimates[0] ? formatNPR(r.estimates[0].total) : "No vehicle"}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                {results.every((r) => r.estimates.length) ? (
                  <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/40 px-5 py-3">
                    <span className="text-sm">Total, best fit for each run</span>
                    <span className="whitespace-nowrap font-mono text-lg font-semibold">{formatNPR(results.reduce((a, r) => a + r.estimates[0].total, 0))}</span>
                  </div>
                ) : null}
              </div>
            ) : null}
            {results.map((r, i) => (
              <PickupResult
                key={pickups[i]?.warehouseId ?? i}
                n={results.length > 1 ? i + 1 : null}
                title={pickups[i]?.warehouse?.name ?? "Pickup"}
                items={pickups[i]?.lines.map((l) => `${l.product.name}, ${formatNumber(l.qty)} ${unitLabel(l.product.unit)}`).join("; ")}
                result={r}
                onRequestQuotation={onRequestQuotation}
              />
            ))}
          </>
        ) : calc.isPending ? (
          <div className="grid gap-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
          </div>
        ) : (
          <EmptyState
            icon={<Truck />}
            title="No estimate yet"
            description="Choose products, quantities and a destination, then calculate to compare vehicles, routes and transparent delivery costs."
          />
        )}
      </div>
    </div>
  );
}

const runColor = (n: number) => ROUTE_COLORS[(n - 1) % ROUTE_COLORS.length];

function RunChip({ n }: { n: number }) {
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: runColor(n) }} aria-label={`Pickup ${n}`}>
      {n}
    </span>
  );
}

function PickupResult({
  n,
  title,
  items,
  result,
  onRequestQuotation,
}: {
  n: number | null;
  title: string;
  items?: string;
  result: DeliveryResult;
  onRequestQuotation: (e: DeliveryEstimate) => void;
}) {
  return (
    <section
      id={n ? `run-${n}` : undefined}
      className={cn("grid scroll-mt-24 gap-4", n && "rounded-xl border border-l-4 border-border bg-muted/30 p-4")}
      style={n ? { borderLeftColor: runColor(n) } : undefined}
    >
      {n ? (
        <header className="flex items-start gap-3">
          <RunChip n={n} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium" style={{ color: runColor(n) }}>Pickup {n}</p>
            <h2 className="font-sans text-base font-semibold">{title}</h2>
            {items ? <p className="text-sm text-muted-foreground">{items}</p> : null}
          </div>
          {result.estimates[0] ? (
            <div className="text-right">
              <p className="whitespace-nowrap font-mono font-semibold">{formatNPR(result.estimates[0].total)}</p>
              <p className="text-xs text-muted-foreground">Best fit</p>
            </div>
          ) : null}
        </header>
      ) : null}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3">
          <span className="flex items-center gap-2 text-sm font-semibold"><Route className="size-4" style={{ color: runColor(n ?? 1) }} /> Route</span>
          <span className="text-sm"><span className="font-mono font-semibold">{formatDistanceKm(result.route.distanceKm)}</span></span>
          <span className="text-sm"><span className="font-mono font-semibold">{formatDuration(result.route.durationMin)}</span> <span className="text-muted-foreground">drive</span></span>
          <span className="ml-auto text-xs text-muted-foreground">{result.route.source}</span>
        </div>
        {result.route.warnings.length ? (
          <ul className="grid gap-1 border-t border-warning/25 bg-warning/5 px-5 py-2.5 text-sm text-warning">
            {result.route.warnings.map((w) => (
              <li key={w} className="flex items-center gap-2"><TriangleAlert className="size-4 shrink-0" />{w}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <h3 className="font-sans text-base font-semibold">Compare vehicles ({result.estimates.length})</h3>
      <div className="grid gap-3">
        {result.estimates.map((e, i) => (
          <VehicleEstimateCard key={e.id} estimate={e} onRequestQuotation={onRequestQuotation} defaultOpen={i === 0 && !n} />
        ))}
      </div>
    </section>
  );
}
