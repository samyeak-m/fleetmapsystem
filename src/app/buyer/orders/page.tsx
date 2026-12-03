"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { Package } from "lucide-react";
import { useOrders } from "@/lib/api/hooks";
import { formatNPR, formatDate, unitLabel } from "@/lib/formatting";

export default function BuyerOrdersPage() {
  const { data: orders, isLoading } = useOrders();
  return (
    <div>
      <PageHeader title="Orders" description="All your orders and their current status." />
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : orders && orders.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs">{o.code}</TableCell>
                    <TableCell className="font-medium">{o.productName}</TableCell>
                    <TableCell className="text-muted-foreground">{o.supplierName}</TableCell>
                    <TableCell>{o.quantity} {unitLabel(o.unit)}</TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(o.createdAt)}</TableCell>
                    <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                    <TableCell className="text-right font-mono">{o.total == null ? "—" : formatNPR(o.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState icon={<Package />} title="No orders yet" description="Start from the marketplace." className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
