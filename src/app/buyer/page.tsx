"use client";
import Link from "next/link";
import { Calculator, FileText, Package, ShoppingCart, Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/common/misc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders, useQuotations } from "@/lib/api/hooks";
import { formatNPR, formatDate, unitLabel } from "@/lib/formatting";

export default function BuyerOverview() {
  const { data: orders, isLoading } = useOrders();
  const { data: quotations } = useQuotations();

  const active = orders?.filter((o) => !["delivered", "cancelled", "rejected"].includes(o.status)).length ?? 0;
  const inTransit = orders?.filter((o) => o.status === "in_transit").length ?? 0;
  const delivered = orders?.filter((o) => o.status === "delivered").length ?? 0;

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Your procurement and delivery at a glance."
        action={
          <div className="flex gap-2">
            <Button variant="outline" asChild><Link href="/marketplace"><ShoppingCart className="size-4" /> Marketplace</Link></Button>
            <Button asChild><Link href="/buyer/estimates"><Calculator className="size-4" /> Calculate delivery</Link></Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active orders" value={active} icon={<Package />} />
        <StatCard label="Open quotations" value={quotations?.length ?? 0} icon={<FileText />} />
        <StatCard label="In transit" value={inTransit} icon={<Truck />} />
        <StatCard label="Delivered" value={delivered} icon={<ShoppingCart />} />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between border-b">
          <CardTitle>Recent orders</CardTitle>
          <Button variant="ghost" size="sm" asChild><Link href="/buyer/orders">View all</Link></Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders?.slice(0, 5).map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs">{o.code}</TableCell>
                    <TableCell className="font-medium">{o.productName}</TableCell>
                    <TableCell>{o.quantity} {unitLabel(o.unit)}</TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                    <TableCell className="text-right font-mono">{o.total == null ? "—" : formatNPR(o.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <p className="mt-4 text-xs text-muted-foreground">
        Showing sample data · created dates like {orders ? formatDate(orders[0]?.createdAt) : "—"} are illustrative.
      </p>
    </div>
  );
}
