"use client";
import { ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { SendQuotationDialog } from "@/features/create/create-dialogs";
import { useOrders } from "@/lib/api/hooks";
import { formatDate, formatNumber, unitLabel } from "@/lib/formatting";

const ANSWERABLE = ["enquiry_submitted", "awaiting_supplier"];

export default function SupplierEnquiriesPage() {
  const { data, isLoading } = useOrders();
  const open = (data ?? [])
    .filter((o) => ANSWERABLE.includes(o.status))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div>
      <PageHeader title="Enquiries" description="Buyers waiting for your price. Oldest first, so nobody waits too long." />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : open.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Enquiry</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Deliver to</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {open.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{o.code}</TableCell>
                    <TableCell className="font-medium">{o.productName}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(o.quantity)} {unitLabel(o.unit)}</TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(o.createdAt)}</TableCell>
                    <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                    <TableCell className="text-right"><SendQuotationDialog order={o} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={<ClipboardList />}
              title="No enquiries to answer"
              description="New enquiries from buyers show up here. Sent quotations move to Quotations."
              className="m-4"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
