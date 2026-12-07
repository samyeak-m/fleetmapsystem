"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, Search, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { ProductsTable } from "@/components/marketplace/products-table";
import { AddProductDialog } from "@/features/create/create-dialogs";
import { useProducts, useSuppliers } from "@/lib/api/hooks";

export function ProductCatalogue({
  description,
  showSupplier = false,
  supplierId,
}: {
  description: string;
  showSupplier?: boolean;
  supplierId?: string;
}) {
  const { data, isLoading } = useProducts({ perPage: 100, supplierId });
  const suppliers = useSuppliers().data;
  const supplierName = supplierId ? (suppliers?.find((s) => s.id === supplierId)?.name ?? "Unknown supplier") : null;
  const pathname = usePathname();
  const [q, setQ] = React.useState("");
  const needle = q.trim().toLowerCase();
  const items = (data?.items ?? []).filter(
    (p) => !needle || p.name.toLowerCase().includes(needle) || p.supplierName.toLowerCase().includes(needle),
  );

  return (
    <div>
      <PageHeader title="Products" description={description} action={<AddProductDialog />} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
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
        {supplierName ? (
          <Link
            href={pathname}
            aria-label={`Clear supplier filter ${supplierName}`}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card pl-3 pr-2 text-sm font-medium shadow-xs transition-colors hover:bg-muted"
          >
            {supplierName}
            <X className="size-4 text-muted-foreground" />
          </Link>
        ) : null}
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
              title={needle ? "No products match" : supplierName ? `${supplierName} has no products` : "No products yet"}
              description={needle ? "Try a shorter name or clear the search." : supplierName ? "Clear the supplier filter to see every listing." : "Add the first product to list it in the marketplace."}
              className="m-4"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
