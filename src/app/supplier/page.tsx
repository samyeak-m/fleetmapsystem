"use client";
import Link from "next/link";
import { Boxes, FileText, Package, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProductsTable } from "@/components/marketplace/products-table";
import { Skeleton } from "@/components/ui/skeleton";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";
import { AddProductDialog, AddWarehouseDialog } from "@/features/create/create-dialogs";
import { useProducts } from "@/lib/api/hooks";

const ICONS = { products: <Package />, stock: <Boxes />, enquiries: <FileText />, revenue: <Wallet /> };

export default function SupplierOverview() {
  const { data, isLoading } = useProducts({ perPage: 100 });
  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Your catalogue, inventory and sales at a glance."
        action={
          <div className="flex flex-wrap gap-2">
            <AddWarehouseDialog variant="outline" />
            <AddProductDialog />
          </div>
        }
      />

      <OverviewDashboard role="supplier" icons={ICONS} />

      <Card className="gap-0 overflow-hidden">
        <CardHeader className="flex-row items-center justify-between border-b py-4 [.border-b]:pb-4">
          <CardTitle>Catalogue</CardTitle>
          <Button variant="ghost" size="sm" asChild><Link href="/supplier/products">View all</Link></Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <ProductsTable products={items.slice(0, 6)} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
