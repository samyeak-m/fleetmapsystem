import Link from "next/link";
import { BadgeCheck, MapPin, Package, Star } from "lucide-react";
import type { Supplier } from "@/types";

export function SupplierCard({ supplier }: { supplier: Supplier }) {
  return (
    <Link
      href={`/suppliers/${supplier.slug}`}
      className="group flex items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/40"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-graphite font-display text-lg font-semibold text-primary">
        {supplier.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 font-display text-sm font-semibold group-hover:text-primary">
          <span className="truncate">{supplier.name}</span>
          {supplier.verified ? <BadgeCheck className="size-4 shrink-0 text-success" /> : null}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{supplier.district}</span>
          <span className="inline-flex items-center gap-1"><Package className="size-3" />{supplier.productCount} products</span>
          {supplier.rating != null ? (
            <span className="inline-flex items-center gap-1"><Star className="size-3 fill-warning text-warning" />{supplier.rating.toFixed(1)}</span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
