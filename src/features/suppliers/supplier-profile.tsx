"use client";
import Link from "next/link";
import { BadgeCheck, MapPin, Package, Star } from "lucide-react";
import { useSupplier } from "@/lib/api/hooks";
import { ProductCard } from "@/components/marketplace/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/misc";

export function SupplierProfile({ slug }: { slug: string }) {
  const { data, isLoading } = useSupplier(slug);

  if (isLoading) return <Skeleton className="h-40 rounded-lg" />;
  if (!data) {
    return (
      <EmptyState
        icon={<Package />}
        title="Supplier not found"
        action={<Button asChild><Link href="/suppliers">All suppliers</Link></Button>}
      />
    );
  }

  const { supplier, products } = data;
  return (
    <div>
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-xs sm:flex-row sm:items-center">
        <span className="flex size-16 items-center justify-center rounded-lg bg-graphite font-display text-2xl font-semibold text-primary">
          {supplier.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}
        </span>
        <div className="flex-1">
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold">
            {supplier.name}
            {supplier.verified ? <BadgeCheck className="size-5 text-success" /> : null}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{supplier.district}</span>
            <span className="inline-flex items-center gap-1"><Package className="size-4" />{supplier.productCount} products</span>
            {supplier.rating != null ? <span className="inline-flex items-center gap-1"><Star className="size-4 fill-warning text-warning" />{supplier.rating.toFixed(1)}</span> : null}
          </div>
          {supplier.about ? <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{supplier.about}</p> : null}
        </div>
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold">Products</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
}
