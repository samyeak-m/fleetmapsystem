import type { Product } from "@/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StockBadge } from "@/components/common/status-badge";
import { formatNPR, unitLabel } from "@/lib/formatting";

export function ProductsTable({ products, showSupplier = false }: { products: Product[]; showSupplier?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          {showSupplier ? <TableHead>Supplier</TableHead> : null}
          <TableHead>Category</TableHead>
          <TableHead>Availability</TableHead>
          <TableHead className="text-right">Min. order</TableHead>
          <TableHead className="text-right">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((p) => (
          <TableRow key={p.id}>
            <TableCell>
              <span className="block font-medium">{p.name}</span>
              <span className="block text-xs text-muted-foreground">{p.warehouseName}</span>
            </TableCell>
            {showSupplier ? <TableCell className="text-muted-foreground">{p.supplierName}</TableCell> : null}
            <TableCell className="text-muted-foreground">{p.categoryName}</TableCell>
            <TableCell>
              <StockBadge status={p.availability} />
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {p.minOrderQty} {unitLabel(p.unit)}
            </TableCell>
            <TableCell className="text-right font-mono font-medium">
              {p.price == null ? (
                <span className="font-sans font-normal text-muted-foreground">On request</span>
              ) : (
                `${formatNPR(p.price)}/${unitLabel(p.unit)}`
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
