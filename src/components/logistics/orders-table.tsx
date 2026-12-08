"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Order } from "@/types";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { formatNPR, formatDate, formatNumber, unitLabel } from "@/lib/formatting";

/** `detailPath` is the role's order list, e.g. "/supplier/orders"; rows open `${detailPath}/${code}`. */
export function OrdersTable({ orders, limit, detailPath }: { orders: Order[]; limit?: number; detailPath: string }) {
  const href = useWorkspaceHref();
  const router = useRouter();
  const to = (o: Order) => href(`${detailPath}/${encodeURIComponent(o.code)}`);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Product</TableHead>
          <TableHead>Quantity</TableHead>
          <TableHead>Destination</TableHead>
          <TableHead>Created</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.slice(0, limit).map((o) => (
          <TableRow key={o.id} onClick={() => router.push(to(o))} className="cursor-pointer">
            <TableCell className="font-mono text-xs text-muted-foreground">
              <Link href={to(o)} onClick={(e) => e.stopPropagation()} className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                {o.code}
              </Link>
            </TableCell>
            <TableCell>
              <span className="block font-medium">{o.productName}</span>
              <span className="block text-xs text-muted-foreground">{o.supplierName}</span>
            </TableCell>
            <TableCell className="tabular-nums">{formatNumber(o.quantity)} {unitLabel(o.unit)}</TableCell>
            <TableCell>{o.destinationDistrict}</TableCell>
            <TableCell className="text-muted-foreground">{formatDate(o.createdAt)}</TableCell>
            <TableCell><OrderStatusBadge status={o.status} /></TableCell>
            <TableCell className="text-right font-mono font-medium">
              {o.total == null ? <span className="font-sans font-normal text-muted-foreground">Awaiting quote</span> : formatNPR(o.total)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
