"use client";
import * as React from "react";
import { toast } from "sonner";
import { LocateFixed, MapPin, Plus, Route, Trash2, TriangleAlert, Truck, Warehouse as WarehouseIcon } from "lucide-react";
import type { DeliveryEstimate, LatLng, Product, Warehouse } from "@/types";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { placeName, roadNetwork, VALLEY_CENTER } from "@/mocks/geo";
import { useProducts, useSettings, useWarehouses, useCalculateDeliveries } from "@/lib/api/hooks";
import { useNetwork } from "@/lib/api/haul-hooks";
import { roadsLayer } from "@/features/haul/parts";
import { ROUTE_COLORS } from "@/components/maps/route-colors";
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

type Line = { key: number; productId: string; qty: string };
type Chosen = { key: number; productId: string; qty: number; product?: Product };
type Pickup = { warehouseId: string; warehouse?: Warehouse; lines: CargoLine[] };

function groupByPickup(lines: CargoLine[], warehouses: Warehouse[] = []): Pickup[] {
  const groups = new Map<string, CargoLine[]>();
  for (const l of lines) groups.set(l.product.warehouseId, [...(groups.get(l.product.warehouseId) ?? []), l]);
  return [...groups].map(([warehouseId, ls]) => ({ warehouseId, warehouse: warehouses.find((w) => w.id === warehouseId), lines: ls }));
}

export function DeliveryPlanner({ product: fixedProduct }: { product?: Product }) {
  const { data: productList } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();
  const calc = useCalculateDeliveries();

  const products = productList?.items ?? [];
  const [lines, setLines] = React.useState<Line[]>([{ key: 0, productId: fixedProduct?.id ?? "", qty: String(fixedProduct?.minOrderQty ?? 1) }]);
  const { data: network } = useNetwork();
  const roads = React.useMemo<GeoJSON.FeatureCollection>(
    () => ({ type: "FeatureCollection", features: [...roadNetwork.features, ...(network ? roadsLayer(network.segments).features : [])] }),
    [network],
  );
  const [destination, setDestination] = React.useState<(LatLng & { label: string }) | null>(null);
  const [located, setLocated] = React.useState<LatLng | null>(null);
  const [locating, setLocating] = React.useState(false);
  const { data: settings } = useSettings();
  const [returnChoice, setReturnTrip] = React.useState<boolean | null>(null);
  const returnTrip = returnChoice ?? settings?.returnTripDefault ?? true;
  const [roadsChoice, setRoadsChoice] = React.useState<boolean | null>(null);

  const productOf = (id: string) => (fixedProduct?.id === id ? fixedProduct : products.find((p) => p.id === id));
  const chosen: Chosen[] = lines.map((l) => ({ ...l, qty: l.qty.trim() ? Number(l.qty) : NaN, product: productOf(l.productId) }));
  const ready = chosen.filter((l): l is Chosen & CargoLine => !!l.product && l.qty > 0);
  const pickups = groupByPickup(ready, warehouses);
  const optionsFor = (i: number) => products.filter((p) => !lines.some((l, j) => j !== i && l.productId === p.id));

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
  // Planning view shows the network; a calculated route hides it unless the user turns it back on.
  const showRoads = roadsChoice ?? !results;

  const markers: MapMarker[] = React.useMemo(() => {
    const picked = lines.map((l) => (l.productId === fixedProduct?.id ? fixedProduct : productList?.items.find((p) => p.id === l.productId))?.warehouseId);
    const shown = (warehouses ?? []).filter((w) => !results || picked.includes(w.id));
    const list: MapMarker[] = shown.map((w) => ({
      id: w.id,
      lng: w.lng,
      lat: w.lat,
      label: w.name,
      kind: picked.includes(w.id) ? ("pickup" as const) : ("warehouse" as const),
    }));
    if (destination) list.push({ id: "dest", ...destination, kind: "destination" });
    return list;
  }, [results, warehouses, lines, fixedProduct, productList, destination]);

  const routes = React.useMemo<GeoJSON.MultiLineString | null>(
    () => (results ? { type: "MultiLineString", coordinates: results.map((r) => r.route.geometry.coordinates) } : null),
    [results],
  );

  function onPick(p: LatLng) {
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
                        <Select value={l.productId} onValueChange={(v) => patchLine(l.key, { productId: v, qty: String(productOf(v)?.minOrderQty ?? 1) })}>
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
                {destination ? <span className="text-xs text-muted-foreground">Click the map to move it</span> : null}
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
              </div>
            </div>

            <label className="flex h-11 items-center justify-between gap-3 rounded-md border border-border px-3">
              <span className="text-sm">Include empty return trip</span>
              <Switch checked={returnTrip} onCheckedChange={setReturnTrip} />
            </label>
          </div>

          <div className="border-t border-border p-5 pt-4">
            <Button onClick={onCalculate} disabled={!chosen[0].product || calc.isPending} className="h-11 w-full">
              {calc.isPending ? "Calculating…" : "Calculate delivery"}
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
            roads={roads}
            showRoads={showRoads}
            onPick={onPick}
            focus={located}
            className="size-full"
          />
          {!destination ? (
            <span className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-graphite/90 px-3.5 py-1.5 text-xs font-medium text-white shadow-float">
              Click the map to set your delivery site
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
      <div className="flex items-center justify-between">
        <h3 className="font-sans text-base font-semibold">Compare vehicles ({result.estimates.length})</h3>
        <span className="text-xs text-muted-foreground">Best fit first, then lowest cost</span>
      </div>
      <div className="grid gap-3">
        {result.estimates.map((e, i) => (
          <VehicleEstimateCard key={e.id} estimate={e} onRequestQuotation={onRequestQuotation} defaultOpen={i === 0 && !n} />
        ))}
      </div>
    </section>
  );
}
