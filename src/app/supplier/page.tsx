"use client";
import Link from "next/link";
import { Boxes, FileText, Package, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/common/misc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useProducts } from "@/lib/api/hooks";
import { formatNPR, unitLabel } from "@/lib/formatting";

export default function SupplierOverview() {
  const { data, isLoading } = useProducts({ perPage: 100 });
  const items = data?.items ?? [];
  const inStock = items.filter((p) => p.availability === "in_stock").length;

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Your catalogue, inventory and sales at a glance."
        action={<Button asChild><Link href="/supplier/products"><Package className="size-4" /> Manage products</Link></Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Products listed" value={isLoading ? "—" : items.length} icon={<Package />} />
        <StatCard label="In stock" value={isLoading ? "—" : inStock} icon={<Boxes />} />
        <StatCard label="Open enquiries" value={3} icon={<FileText />} />
        <StatCard label="Orders this month" value={5} icon={<TrendingUp />} />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between border-b">
          <CardTitle>Catalogue</CardTitle>
          <Button variant="ghost" size="sm" asChild><Link href="/supplier/products">View all</Link></Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Product</TableHead><TableHead>Category</TableHead><TableHead>Availability</TableHead><TableHead className="text-right">Price</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {items.slice(0, 6).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.categoryName}</TableCell>
                    <TableCell><Badge variant={p.availability === "in_stock" ? "success" : "warning"}>{p.availability.replace(/_/g, " ")}</Badge></TableCell>
                    <TableCell className="text-right font-mono">{p.price == null ? "—" : `${formatNPR(p.price)}/${unitLabel(p.unit)}`}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
