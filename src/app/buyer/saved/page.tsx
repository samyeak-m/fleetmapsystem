"use client";
import { PageHeader } from "@/components/layout/page-header";
import { ProductCard } from "@/components/marketplace/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { Heart } from "lucide-react";
import { useFeaturedProducts } from "@/lib/api/hooks";

export default function BuyerSavedPage() {
  const { data, isLoading } = useFeaturedProducts();
  return (
    <div>
      <PageHeader title="Saved products" description="Products you've bookmarked for quick re-ordering." />
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-lg" />)}
        </div>
      ) : data && data.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : (
        <EmptyState icon={<Heart />} title="Nothing saved yet" description="Tap the heart on a product to save it here." />
      )}
    </div>
  );
}
