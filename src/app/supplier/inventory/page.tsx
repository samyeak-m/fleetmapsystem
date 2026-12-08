"use client";
import * as React from "react";
import Link from "next/link";
import { Boxes, MapPin } from "lucide-react";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import type { Product } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { StockBadge } from "@/components/common/status-badge";
import { AddProductDialog, UpdateStockDialog } from "@/features/create/create-dialogs";
import { useProducts } from "@/lib/api/hooks";
import { formatNPR, formatNumber, sentenceFromSnake, unitLabel } from "@/lib/formatting";

type Level = Product["availability"];
const NEEDS_ATTENTION: Level[] = ["out_of_stock", "low_stock", "made_to_order", "in_stock"];

export default function SupplierInventoryPage() {
  const href = useWorkspaceHref();
  const { data, isLoading } = useProducts({ perPage: 100 });
  const [filter, setFilter] = React.useState<Level | "all">("all");
  const items = [...(data?.items ?? [])].sort(
    (a, b) => NEEDS_ATTENTION.indexOf(a.availability) - NEEDS_ATTENTION.indexOf(b.availability) || a.name.localeCompare(b.name),
  );
  const shown = filter === "all" ? items : items.filter((p) => p.availability === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="Stock levels buyers see in the marketplace. Items that need restocking come first."
        action={<AddProductDialog />}
      />

      {isLoading ? (
        <Skeleton className="h-20 rounded-xl" />
      ) : (
        <CountTabs
          label="Filter by stock level"
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: "all", label: "All", count: items.length },
            ...NEEDS_ATTENTION.map((l) => ({ key: l, label: sentenceFromSnake(l), count: items.filter((p) => p.availability === l).length })),
          ]}
        />
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : shown.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Min. order</TableHead>
                  <TableHead>Stock level</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <span className="block font-medium">{p.name}</span>
                      <span className="block text-xs text-muted-foreground">{p.categoryName}</span>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={href(`/supplier/warehouses?w=${encodeURIComponent(p.warehouseId)}`)}
                        className="inline-flex items-center gap-1.5 rounded-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                        title="Show on map"
                      >
                        <MapPin className="size-3.5 shrink-0" />
                        {p.warehouseName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right">
                      {p.price == null ? (
                        <span className="text-muted-foreground">On request</span>
                      ) : (
                        <span className="font-mono">{formatNPR(p.price)} <span className="font-sans text-xs text-muted-foreground">/ {unitLabel(p.unit)}</span></span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(p.minOrderQty)} {unitLabel(p.unit)}</TableCell>
                    <TableCell><StockBadge status={p.availability} /></TableCell>
                    <TableCell className="text-right"><UpdateStockDialog product={p} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState icon={<Boxes />} title="Nothing here" description="No products have this stock level." className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
