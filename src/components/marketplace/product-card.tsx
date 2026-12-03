import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import type { Product } from "@/types";
import { ProductThumb } from "./product-thumb";
import { Badge } from "@/components/ui/badge";
import { formatNPR, unitLabel } from "@/lib/formatting";
import { cn } from "@/lib/utils";

const AVAIL: Record<Product["availability"], { label: string; variant: React.ComponentProps<typeof Badge>["variant"] }> = {
  in_stock: { label: "In stock", variant: "success" },
  low_stock: { label: "Low stock", variant: "warning" },
  made_to_order: { label: "Made to order", variant: "info" },
  out_of_stock: { label: "Out of stock", variant: "muted" },
};

export function ProductCard({ product }: { product: Product }) {
  const avail = AVAIL[product.availability];
  return (
    <Link
      href={`/marketplace/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xs transition-colors hover:border-primary/40 hover-lift"
    >
      <ProductThumb product={product} className="aspect-[4/3]" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{product.categoryName}</span>
          <Badge variant={avail.variant}>{avail.label}</Badge>
        </div>
        <h3 className="font-display text-sm font-semibold leading-snug line-clamp-2 group-hover:text-primary">
          {product.name}
        </h3>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {product.supplierName}
          {product.supplierVerified ? (
            <BadgeCheck className="size-3.5 text-success" aria-label="Verified supplier" />
          ) : null}
        </p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5" /> {product.district}
        </p>
        <div className="mt-auto flex items-end justify-between pt-2">
          <span className={cn("font-mono text-base font-semibold", product.price == null && "text-muted-foreground")}>
            {product.price == null ? "On request" : formatNPR(product.price)}
            {product.price != null ? (
              <span className="text-xs font-normal text-muted-foreground"> /{unitLabel(product.unit)}</span>
            ) : null}
          </span>
          <span className="text-xs text-muted-foreground">MOQ {product.minOrderQty}</span>
        </div>
      </div>
    </Link>
  );
}
