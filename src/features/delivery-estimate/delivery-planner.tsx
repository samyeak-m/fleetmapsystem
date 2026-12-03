"use client";
import * as React from "react";
import { toast } from "sonner";
import { Info, MapPin, Truck, Warehouse as WarehouseIcon } from "lucide-react";
import type { DeliveryEstimate, Product } from "@/types";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { destinations, roadNetwork, VALLEY_CENTER } from "@/mocks/geo";
import { useProducts, useWarehouses, useCalculateDelivery } from "@/lib/api/hooks";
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
  const [destId, setDestId] = React.useState(destinations[0].id);
  const [returnTrip, setReturnTrip] = React.useState(true);
  const [showRoads, setShowRoads] = React.useState(true);

  const product = fixedProduct ?? products.find((p) => p.id === productId);
  const warehouse = warehouses?.find((w) => w.id === product?.warehouseId);
  const destination = destinations.find((d) => d.id === destId)!;
  const result = calc.data;

  const markers: MapMarker[] = React.useMemo(() => {
    const list: MapMarker[] =
      warehouses?.map((w) => ({
        id: w.id,
        lng: w.lng,
        lat: w.lat,
        label: w.name,
        kind: w.id === warehouse?.id ? ("pickup" as const) : ("warehouse" as const),
      })) ?? [];
    list.push({
      id: "dest",
      lng: destination.lng,
      lat: destination.lat,
      label: destination.name,
      kind: "destination",
    });
    return list;
  }, [warehouses, warehouse?.id, destination]);

  function onCalculate() {
    if (!product || !warehouse) {
      toast.error("Select a product first.");
      return;
    }
    if (!qty || qty < product.minOrderQty) {
      toast.error(`Minimum order is ${product.minOrderQty} ${unitLabel(product.unit)}.`);
      return;
    }
    const cargo = estimateCargo(product, qty);
    calc.mutate({
      origin: { lat: warehouse.lat, lng: warehouse.lng },
      originLabel: warehouse.name,
      destination: { lat: destination.lat, lng: destination.lng },
      destinationLabel: destination.name,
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
      <div className="flex flex-col gap-4">
        <div className="rounded-lg border border-border bg-card p-5 shadow-xs">
          <h2 className="font-display text-sm font-semibold">Delivery details</h2>

          <div className="mt-4 grid gap-4">
            {!fixedProduct ? (
              <div className="grid gap-2">
                <Label>Product</Label>
                <Select value={productId} onValueChange={(v) => { setProductId(v); const p = products.find((x) => x.id === v); if (p) setQty(p.minOrderQty); }}>
                  <SelectTrigger><SelectValue placeholder="Choose a product" /></SelectTrigger>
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
              <Label htmlFor="qty">Quantity ({product ? unitLabel(product.unit) : "unit"})</Label>
              <Input id="qty" type="number" min={product?.minOrderQty ?? 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
              {product ? (
                <p className="text-xs text-muted-foreground">Minimum order {product.minOrderQty} {unitLabel(product.unit)}</p>
              ) : null}
            </div>

            <div className="grid gap-2">
              <Label>Deliver to</Label>
              <Select value={destId} onValueChange={setDestId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {destinations.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name} · {d.district}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Or click anywhere on the map to drop a destination near these sites.</p>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2.5">
              <span className="text-sm">Include empty return trip</span>
              <Switch checked={returnTrip} onCheckedChange={setReturnTrip} />
            </label>

            <Button onClick={onCalculate} disabled={!product || calc.isPending} size="lg">
              {calc.isPending ? "Calculating…" : "Calculate delivery"}
            </Button>
          </div>
        </div>

        {warehouse && product ? (
          <div className="rounded-lg border border-border bg-card p-4 text-sm shadow-xs">
            <p className="flex items-center gap-2 font-medium"><WarehouseIcon className="size-4 text-success" /> Pickup</p>
            <p className="mt-1 text-muted-foreground">{warehouse.name}, {warehouse.district}</p>
            <p className="mt-3 flex items-center gap-2 font-medium"><MapPin className="size-4 text-primary" /> Destination</p>
            <p className="mt-1 text-muted-foreground">{destination.name}, {destination.district}</p>
            {cargo ? (
              <p className="mt-3 flex items-start gap-2 rounded-md bg-muted/50 px-2.5 py-2 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {cargo.weightKg != null
                  ? `Estimated cargo weight ${cargo.weightKg.toLocaleString("en-IN")} kg.`
                  : "Cargo weight unknown for this unit — payload is shown as a review item, never assumed to pass."}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Map + results */}
      <div className="flex flex-col gap-4">
        <div className="relative h-[360px] overflow-hidden rounded-lg border border-border shadow-xs">
          <MapCanvas
            center={VALLEY_CENTER}
            markers={markers}
            route={result?.route.geometry ?? null}
            roads={roadNetwork}
            showRoads={showRoads}
            className="size-full"
          />
          <button
            type="button"
            onClick={() => setShowRoads((s) => !s)}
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
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-xs">
              <span className="font-medium">Route</span>
              <span className="text-muted-foreground">{formatDistanceKm(result.route.distanceKm)}</span>
              <span className="text-muted-foreground">{formatDuration(result.route.durationMin)}</span>
              <span className="ml-auto text-xs text-muted-foreground">{result.route.source}</span>
            </div>
            {result.route.warnings.length ? (
              <ul className="rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-warning">
                {result.route.warnings.map((w) => <li key={w}>• {w}</li>)}
              </ul>
            ) : null}
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Compare vehicles ({result.estimates.length})</h2>
              <span className="text-xs text-muted-foreground"><Truck className="mr-1 inline size-3.5" />ordered by suitability, then cost</span>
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
