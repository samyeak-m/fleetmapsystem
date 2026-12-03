import Link from "next/link";
import { ArrowUpRight, BadgeCheck, MapPin } from "lucide-react";
import type { Product } from "@/types";
import { ProductThumb } from "./product-thumb";
import { formatNPR, unitLabel } from "@/lib/formatting";
import { cn } from "@/lib/utils";

const AVAIL: Record<Product["availability"], { label: string; dot: string }> = {
  in_stock: { label: "In stock", dot: "bg-success" },
  low_stock: { label: "Low stock", dot: "bg-warning" },
  made_to_order: { label: "Made to order", dot: "bg-info" },
  out_of_stock: { label: "Out of stock", dot: "bg-muted-foreground" },
};

export function ProductCard({ product, preload }: { product: Product; preload?: boolean }) {
  const avail = AVAIL[product.availability];
  return (
    <Link
      href={`/marketplace/${product.slug}`}
      className="group flex flex-col rounded-2xl bg-card p-2 ring-1 ring-border transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative overflow-hidden rounded-xl">
        <ProductThumb product={product} className="aspect-[4/3]" preload={preload} />
        <span className="pointer-events-none absolute inset-0 bg-linear-to-t from-[rgb(15_20_25/0.5)] via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-graphite shadow-sm">
          <span className={cn("size-1.5 rounded-full", avail.dot)} />
          {avail.label}
        </span>
        <span className="absolute bottom-3 left-3 inline-flex translate-y-2 items-center gap-1 text-sm font-medium text-white opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100">
          <MapPin className="size-3.5" /> Ships from {product.district}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <p className="text-xs font-medium text-muted-foreground">{product.categoryName}</p>
        <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug">{product.name}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className="truncate">{product.supplierName}</span>
          {product.supplierVerified ? (
            <BadgeCheck className="size-4 shrink-0 text-success" aria-label="Verified supplier" />
          ) : null}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3 border-t border-border/70 pt-3">
            <div className="min-w-0">
              {product.price == null ? (
                <span className="font-display text-xl font-bold text-muted-foreground">Price on request</span>
              ) : (
                <p className="leading-none">
                  <span className="font-display text-2xl font-bold tabular-nums">{formatNPR(product.price)}</span>
                  <span className="text-sm text-muted-foreground"> /{unitLabel(product.unit)}</span>
                </p>
              )}
              <p className="mt-1.5 text-xs text-muted-foreground">
                Min. order {product.minOrderQty}
              </p>
            </div>
            <span className="inline-flex h-10 shrink-0 items-center rounded-full bg-muted px-3 text-sm font-semibold transition-[background-color,color,padding] duration-300 group-hover:bg-primary group-hover:pl-4 group-hover:text-primary-foreground">
              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-300 group-hover:mr-1.5 group-hover:max-w-12 group-hover:opacity-100">
                View
              </span>
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
