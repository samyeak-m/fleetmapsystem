import type { Order } from "@/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { formatNPR, formatDate, unitLabel } from "@/lib/formatting";

export function OrdersTable({ orders }: { orders: Order[] }) {
  return (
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
  );
}
