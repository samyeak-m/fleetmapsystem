"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { MapPin, Warehouse as WarehouseIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { AddWarehouseDialog } from "@/features/create/create-dialogs";
import { MapCanvas, type MapMarker } from "@/components/maps/map";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { VALLEY_CENTER } from "@/mocks/geo";
import { useProducts, useWarehouses } from "@/lib/api/hooks";
import { cn } from "@/lib/utils";

export default function SupplierWarehousesPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-[480px] rounded-lg" />}>
      <Warehouses />
    </React.Suspense>
  );
}

function Warehouses() {
  const { data, isLoading } = useWarehouses();
  const { data: catalogue } = useProducts({ perPage: 100 });
  const linked = useSearchParams().get("w");
  const [selected, setSelected] = React.useState<string | null>(linked);
  const listRef = React.useRef<HTMLUListElement>(null);

  React.useEffect(() => {
    if (data && linked) listRef.current?.querySelector(`[data-id="${CSS.escape(linked)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [data, linked]);

  const warehouses = data ?? [];
  const current = warehouses.find((w) => w.id === selected) ?? null;
  const focus = React.useMemo(() => (current ? { lat: current.lat, lng: current.lng } : null), [current]);
  const markers = React.useMemo<MapMarker[]>(
    () => (data ?? []).map((w) => ({ id: w.id, lng: w.lng, lat: w.lat, label: w.name, kind: "warehouse" })),
    [data],
  );
  const productCount = (id: string) => catalogue?.items.filter((p) => p.warehouseId === id).length;

  function pickOnMap(id: string) {
    setSelected(id);
    listRef.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  return (
    <div>
      <PageHeader
        title="Warehouses"
        badge={data ? <span className="text-sm text-muted-foreground">{warehouses.length} locations</span> : undefined}
        action={<AddWarehouseDialog />}
      />
      {isLoading ? (
        <Skeleton className="h-[480px] rounded-lg" />
      ) : !warehouses.length ? (
        <EmptyState icon={<WarehouseIcon />} title="No warehouses yet" description="Add a pickup location so delivery routes have somewhere to start." />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-[420px] overflow-hidden rounded-lg border border-border bg-card shadow-xs lg:h-[calc(100dvh-11rem)] lg:min-h-[420px]">
            <MapCanvas center={VALLEY_CENTER} markers={markers} selected={selected} onMarkerClick={pickOnMap} focus={focus} fitMarkers className="size-full" />
          </div>
          <ul
            ref={listRef}
            aria-label="Warehouses"
            className="space-y-2 overscroll-contain [scrollbar-width:none] lg:sticky lg:top-20 lg:max-h-[calc(100dvh-11rem)] lg:overflow-y-auto [&::-webkit-scrollbar]:hidden"
          >
            {warehouses.map((w) => {
              const active = w.id === selected;
              const count = productCount(w.id);
              return (
                <li key={w.id} data-id={w.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelected(active ? null : w.id)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg border bg-card p-3.5 text-left shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                      active ? "border-primary ring-1 ring-primary" : "border-border hover:bg-muted/50",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-4",
                        active ? "bg-primary text-primary-foreground" : "bg-graphite text-white",
                      )}
                    >
                      <WarehouseIcon />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium" title={w.name}>
                        {w.name}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <MapPin className="size-3 shrink-0" />
                          <span className="truncate">{w.district}</span>
                        </span>
                        {count != null ? <span className="shrink-0">{count === 1 ? "1 product" : `${count} products`}</span> : null}
                      </span>
                      <span className="mt-1 block font-mono text-[11px] text-muted-foreground">
                        {w.lat.toFixed(4)}, {w.lng.toFixed(4)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
