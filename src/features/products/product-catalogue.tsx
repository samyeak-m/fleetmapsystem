"use client";
import * as React from "react";
import { Package, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { ProductsTable } from "@/components/marketplace/products-table";
import { AddProductDialog } from "@/features/create/create-dialogs";
import { useProducts } from "@/lib/api/hooks";

export function ProductCatalogue({ description, showSupplier = false }: { description: string; showSupplier?: boolean }) {
  const { data, isLoading } = useProducts({ perPage: 100 });
  const [q, setQ] = React.useState("");
  const needle = q.trim().toLowerCase();
  const items = (data?.items ?? []).filter(
    (p) => !needle || p.name.toLowerCase().includes(needle) || p.supplierName.toLowerCase().includes(needle),
  );

  return (
    <div>
      <PageHeader title="Products" description={description} action={<AddProductDialog />} />
      <div className="relative mb-4 max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          maxLength={80}
          onChange={(e) => setQ(e.target.value)}
          placeholder={showSupplier ? "Search products or suppliers" : "Search products"}
          aria-label="Search products"
          className="pl-9"
        />
      </div>
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : items.length ? (
            <ProductsTable products={items} showSupplier={showSupplier} />
          ) : (
            <EmptyState
              icon={<Package />}
              title={needle ? "No products match" : "No products yet"}
              description={needle ? "Try a shorter name or clear the search." : "Add the first product to list it in the marketplace."}
              className="m-4"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
