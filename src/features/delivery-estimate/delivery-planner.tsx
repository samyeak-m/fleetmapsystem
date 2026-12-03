"use client";
import * as React from "react";
import { toast } from "sonner";
import { LocateFixed, MapPin, Route, TriangleAlert, Truck, Warehouse as WarehouseIcon } from "lucide-react";
import type { DeliveryEstimate, LatLng, Product } from "@/types";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { placeName, roadNetwork, VALLEY_CENTER } from "@/mocks/geo";
import { useProducts, useSettings, useWarehouses, useCalculateDelivery } from "@/lib/api/hooks";
import { estimateCargo } from "@/lib/logistics/cargo";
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
import { EmptyState } from "@/components/common/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceKm, formatDuration, unitLabel } from "@/lib/formatting";
import { cn } from "@/lib/utils";

export function DeliveryPlanner({ product: fixedProduct }: { product?: Product }) {
  const { data: productList } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();
  const calc = useCalculateDelivery();

  const products = productList?.items ?? [];
  const [productId, setProductId] = React.useState(fixedProduct?.id ?? "");
  const [qty, setQty] = React.useState<number>(fixedProduct?.minOrderQty ?? 1);
  const [destination, setDestination] = React.useState<(LatLng & { label: string }) | null>(null);
  const [located, setLocated] = React.useState<LatLng | null>(null);
  const [locating, setLocating] = React.useState(false);
  const { data: settings } = useSettings();
  const [returnChoice, setReturnTrip] = React.useState<boolean | null>(null);
  const returnTrip = returnChoice ?? settings?.returnTripDefault ?? true;
  const [roadsChoice, setRoadsChoice] = React.useState<boolean | null>(null);

  const product = fixedProduct ?? products.find((p) => p.id === productId);
  const warehouse = warehouses?.find((w) => w.id === product?.warehouseId);
  const result = calc.data;
  // Planning view shows the network; a calculated route hides it unless the user turns it back on.
  const showRoads = roadsChoice ?? !result;

  const markers: MapMarker[] = React.useMemo(() => {
    const shown = result ? (warehouse ? [warehouse] : []) : (warehouses ?? []);
    const list: MapMarker[] = shown.map((w) => ({
      id: w.id,
      lng: w.lng,
      lat: w.lat,
      label: w.name,
      kind: w.id === warehouse?.id ? ("pickup" as const) : ("warehouse" as const),
    }));
    if (destination) list.push({ id: "dest", ...destination, kind: "destination" });
    return list;
  }, [result, warehouses, warehouse, destination]);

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
    if (!product || !warehouse) {
      toast.error("Select a product first.");
      return;
    }
    if (!destination) {
      toast.error("Click the map to drop a pin on your site.");
      return;
    }
    if (!qty || qty < product.minOrderQty) {
      toast.error(`Minimum order is ${product.minOrderQty} ${unitLabel(product.unit)}.`);
      return;
    }
    const cargo = estimateCargo(product, qty);
    setRoadsChoice(null);
    calc.mutate({
      origin: { lat: warehouse.lat, lng: warehouse.lng },
      originLabel: warehouse.name,
      destination: { lat: destination.lat, lng: destination.lng },
      destinationLabel: destination.label,
      cargo,
      returnTrip,
    });
  }

  function onRequestQuotation(e: DeliveryEstimate) {
    const code = `QTN-${Math.floor(5000 + Math.random() * 4000)}`;
    toast.success(`Quotation requested — ${code}`, {
      description: `${e.vehicleLabel} · we'll confirm availability and the final price.`,
    });
  }

  const cargo = product ? estimateCargo(product, qty) : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      {/* Inputs */}
      <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)] lg:self-start lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="rounded-xl border border-border bg-card shadow-xs">
          <h2 className="border-b border-border px-5 py-3.5 font-sans text-base font-semibold">Delivery details</h2>

          <div className="grid grid-cols-1 gap-5 p-5">
            {!fixedProduct ? (
              <div className="grid gap-2">
                <Label>Product</Label>
                <Select value={productId} onValueChange={(v) => { setProductId(v); const p = products.find((x) => x.id === v); if (p) setQty(p.minOrderQty); }}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Choose a product" /></SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="rounded-md bg-muted/50 px-3 py-2 text-sm">
                <p className="font-medium">{fixedProduct.name}</p>
                <p className="text-xs text-muted-foreground">{fixedProduct.supplierName}</p>
              </div>
            )}

            <div className="grid gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <Label htmlFor="qty">Quantity</Label>
                {product ? (
                  <span className="text-xs text-muted-foreground">Min. order {product.minOrderQty} {product ? unitLabel(product.unit) : "unit"}</span>
                ) : null}
              </div>
              <div className="relative">
                <Input id="qty" type="number" min={product?.minOrderQty ?? 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="h-11 pr-16" />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{product ? unitLabel(product.unit) : "unit"}</span>
              </div>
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
            <Button onClick={onCalculate} disabled={!product || calc.isPending} className="h-11 w-full">
              {calc.isPending ? "Calculating…" : "Calculate delivery"}
            </Button>
          </div>
        </div>

        {warehouse && product ? (
          <div className="rounded-xl border border-border bg-card text-sm shadow-xs">
            <ol className="grid gap-4 p-5">
              <li className="relative flex gap-3 after:absolute after:-bottom-3 after:left-[11px] after:top-7 after:border-l-2 after:border-dashed after:border-border">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success/10 text-success"><WarehouseIcon className="size-3.5" /></span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Pickup</p>
                  <p className="font-medium">{warehouse.name}</p>
                  <p className="text-xs text-muted-foreground">{warehouse.district}</p>
                </div>
              </li>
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
                    Estimated cargo weight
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
            route={result?.route.geometry ?? null}
            roads={roadNetwork}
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

        {result ? (
          <>
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3">
                <span className="flex items-center gap-2 text-sm font-semibold"><Route className="size-4 text-primary" /> Route</span>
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
              <h2 className="font-sans text-base font-semibold">Compare vehicles ({result.estimates.length})</h2>
              <span className="text-xs text-muted-foreground">Best fit first, then lowest cost</span>
            </div>
            <div className="grid gap-3">
              {result.estimates.map((e, i) => (
                <VehicleEstimateCard key={e.id} estimate={e} onRequestQuotation={onRequestQuotation} defaultOpen={i === 0} />
              ))}
            </div>
          </>
        ) : calc.isPending ? (
          <div className="grid gap-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
          </div>
        ) : (
          <EmptyState
            icon={<Truck />}
            title="No estimate yet"
            description="Choose a product, quantity and destination, then calculate to compare vehicles, routes and transparent delivery costs."
          />
        )}
      </div>
    </div>
  );
}
