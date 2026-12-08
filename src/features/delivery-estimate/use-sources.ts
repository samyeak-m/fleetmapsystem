"use client";
import { useQueries } from "@tanstack/react-query";
import type { LatLng, Order, Product } from "@/types";
import { api } from "@/lib/api/client";
import { useProducts, useWarehouses } from "@/lib/api/hooks";
import { estimateCargo } from "@/lib/logistics/cargo";
import { listingsOf, rankSources, sourceOption, type SourceOption } from "@/lib/logistics/source";
import { JOBS } from "@/features/driver/jobs";
import { DISTRICT_CENTRES } from "@/mocks/geo";

export interface Sources {
  /** Cheapest delivered first. Empty when no warehouse has it in stock. */
  options: SourceOption[];
  loading: boolean;
}

/** The order's exact site when the driver app has it, otherwise its district centre. */
export function orderSite(order: Order): (LatLng & { label: string }) | null {
  const job = JOBS.find((j) => j.id === order.code);
  if (job) return { ...job.dest.at, label: job.dest.name };
  const centre = DISTRICT_CENTRES[order.destinationDistrict];
  return centre ? { ...centre, label: `${order.destinationDistrict} (district centre)` } : null;
}

/**
 * Prices each line from every warehouse that lists it, so the cheapest delivered source can load it.
 * ponytail: each line is priced alone; lines sharing a truck from one warehouse are not credited for it.
 */
export function useSources(items: { product?: Product; qty: number }[], site: LatLng | null, returnTrip: boolean): Sources[] {
  const { data: catalogue } = useProducts({ perPage: 100 });
  const { data: warehouses } = useWarehouses();
  const candidates = items.map((it) => (it.product && catalogue ? listingsOf(catalogue.items, it.product) : []));
  const jobs = candidates.flatMap((ls, i) =>
    ls.length > 1 && site && items[i].qty > 0 ? ls.map((product) => ({ i, product, warehouse: warehouses?.find((w) => w.id === product.warehouseId) })) : [],
  );
  const results = useQueries({
    queries: jobs.map(({ i, product, warehouse }) => ({
      queryKey: ["source", product.id, items[i].qty, site?.lat, site?.lng, returnTrip],
      queryFn: () =>
        api.calculateDelivery({
          origin: { lat: warehouse!.lat, lng: warehouse!.lng },
          originLabel: warehouse!.name,
          destination: site!,
          destinationLabel: "Site",
          cargo: estimateCargo(product, items[i].qty),
          returnTrip,
        }),
      enabled: !!warehouse,
      staleTime: Infinity,
    })),
  });

  return candidates.map((ls, i) => {
    if (!ls.length) return { options: [], loading: false };
    const mine = jobs.flatMap((j, k) => (j.i === i ? [{ product: j.product, r: results[k] }] : []));
    return {
      options: rankSources(ls.map((p) => sourceOption(p, items[i].qty, mine.find((m) => m.product.id === p.id)?.r.data))),
      loading: mine.some((m) => m.r.isLoading),
    };
  });
}
