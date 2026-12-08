import type { DeliveryEstimate, Product } from "@/types";
import type { DeliveryResult } from "@/lib/api/types";

type Item = Pick<Product, "name" | "supplierName">;

export const sameItem = (a: Item, b: Item) => a.name === b.name && a.supplierName === b.supplierName;

/** Every warehouse that can supply the item. Out-of-stock listings never win. */
export const listingsOf = (catalogue: Product[], item: Item) =>
  catalogue.filter((p) => sameItem(p, item) && p.availability !== "out_of_stock");

export interface SourceOption {
  product: Product;
  material: number | null;
  delivery: number | null;
  distanceKm: number | null;
  total: number | null;
}

export function sourceOption(product: Product, qty: number, result?: DeliveryResult | null): SourceOption {
  const best = (result?.estimates ?? [])
    .filter((e) => e.suitability.verdict !== "not_feasible")
    .reduce<DeliveryEstimate | null>((a, e) => (!a || e.total < a.total ? e : a), null);
  const material = product.price == null ? null : product.price * qty;
  const delivery = best?.total ?? null;
  return {
    product,
    material,
    delivery,
    distanceKm: result?.route.distanceKm ?? null,
    total: material != null && delivery != null ? material + delivery : null,
  };
}

/** Cheapest delivered total first; ties and unknown totals go to the nearer warehouse. */
export const rankSources = (options: SourceOption[]) =>
  [...options].sort(
    (a, b) => (a.total ?? Infinity) - (b.total ?? Infinity) || (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
  );
