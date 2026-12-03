"use client";
import * as React from "react";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose,
} from "@/components/ui/dialog";
import { useProducts } from "@/lib/api/hooks";
import { formatNPR, unitLabel } from "@/lib/formatting";

export default function SupplierProductsPage() {
  const { data, isLoading } = useProducts({ perPage: 100 });
  const [q, setQ] = React.useState("");
  const items = (data?.items ?? []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader
        title="Products"
        description="Your listed materials and machinery."
        action={
          <Dialog>
            <DialogTrigger asChild><Button><Plus className="size-4" /> Add product</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add product</DialogTitle></DialogHeader>
              <form
                className="grid gap-4"
                onSubmit={(e) => { e.preventDefault(); toast.success("Product saved (demo)"); (e.currentTarget.closest("[role=dialog]")?.querySelector("[data-close]") as HTMLButtonElement)?.click(); }}
              >
                <div className="grid gap-2"><Label htmlFor="pn">Name</Label><Input id="pn" placeholder="e.g. OPC 53-grade cement" required /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2"><Label htmlFor="pp">Price (NPR)</Label><Input id="pp" type="number" min={0} /></div>
                  <div className="grid gap-2"><Label htmlFor="pu">Unit</Label><Input id="pu" placeholder="bag, m³, kg…" /></div>
                </div>
                <DialogFooter>
                  <DialogClose asChild><Button type="button" variant="ghost" data-close>Cancel</Button></DialogClose>
                  <Button type="submit">Save product</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />
      <div className="relative mb-4 max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="pl-9" />
      </div>
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Product</TableHead><TableHead>Category</TableHead><TableHead>Warehouse</TableHead><TableHead>Availability</TableHead><TableHead className="text-right">Price</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.categoryName}</TableCell>
                    <TableCell className="text-muted-foreground">{p.warehouseName}</TableCell>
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
