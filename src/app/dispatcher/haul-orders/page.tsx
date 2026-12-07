"use client";
import * as React from "react";
import Link from "next/link";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { toast } from "sonner";
import { Package, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { HaulBadge, tonnes } from "@/features/haul/parts";
import { NewHaulOrderDialog } from "@/features/haul/dialogs";
import { useCreateHaulDelivery, useDeleteHaulOrder, useHaulOrders } from "@/lib/api/haul-hooks";
import type { HaulOrder } from "@/lib/api/haul-types";
import { formatDate } from "@/lib/formatting";
import { ORDER_STATUS_LABEL, ORDER_STATUSES, PRIORITY_LABEL } from "@/lib/network/constants";
import type { OrderStatus } from "@/lib/network/types";

export default function HaulOrdersPage() {
  const href = useWorkspaceHref();
  const { data, isLoading } = useHaulOrders();
  const deliver = useCreateHaulDelivery();
  const [filter, setFilter] = React.useState<OrderStatus | "all">("all");
  const rows = data ?? [];
  const shown = filter === "all" ? rows : rows.filter((o) => o.status === filter);

  const plan = (o: HaulOrder) =>
    deliver.mutate(
      { order_id: o.id },
      {
        onSuccess: (d) => toast.success(`${d.delivery_number} created: ${d.legs.length} truck leg${d.legs.length === 1 ? "" : "s"}.`),
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Haulage orders"
        description="Factory-to-site loads across Nepal. Create a delivery to let the engine plan the trucks, or open the order in route intelligence to set them yourself."
        action={<NewHaulOrderDialog />}
      />

      {isLoading ? (
        <Skeleton className="h-10 rounded-xl" />
      ) : (
        <CountTabs
          label="Filter by status"
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: "all", label: "All", count: rows.length },
            ...ORDER_STATUSES.map((s) => ({ key: s, label: ORDER_STATUS_LABEL[s], count: rows.filter((o) => o.status === s).length })),
          ]}
        />
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : !shown.length ? (
            <EmptyState icon={<Package />} title="No orders here" className="m-4" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Lane</TableHead>
                  <TableHead>Load</TableHead>
                  <TableHead>Needed by</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((o) => (
                  <TableRow key={o.id} className="align-top">
                    <TableCell>
                      <span className="block font-mono text-xs text-muted-foreground">{o.order_number}</span>
                      <span className="block font-medium">{o.customer_name}</span>
                      {o.priority !== "standard" ? <span className="text-xs text-destructive">{PRIORITY_LABEL[o.priority]} priority</span> : null}
                    </TableCell>
                    <TableCell className="max-w-64 text-sm">
                      <span className="block">{o.factory_name}</span>
                      <span className="block text-xs text-muted-foreground">to {o.project_name}</span>
                    </TableCell>
                    <TableCell className="max-w-56">
                      <span className="block font-mono">{tonnes(o.total_weight_kg)}</span>
                      <span className="block truncate text-xs text-muted-foreground" title={o.items.map((i) => i.material_name).join(", ")}>
                        {o.items.map((i) => i.material_name).join(", ")}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(o.expected_delivery_date)}</TableCell>
                    <TableCell><HaulBadge status={o.status} label={ORDER_STATUS_LABEL} /></TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {o.delivery_id ? (
                          <Button size="sm" variant="outline" asChild>
                            <Link href={href(`/dispatcher/shipments?d=${o.delivery_id}`)}>View shipment</Link>
                          </Button>
                        ) : (
                          <>
                            <Button size="sm" onClick={() => plan(o)} disabled={deliver.isPending}>Create delivery</Button>
                            <DeleteOrder order={o} />
                          </>
                        )}
                      </div>
                    </TableCell>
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

function DeleteOrder({ order }: { order: HaulOrder }) {
  const remove = useDeleteHaulOrder();
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" aria-label={`Delete ${order.order_number}`}>
          <Trash2 className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {order.order_number}?</DialogTitle>
          <DialogDescription>
            {tonnes(order.total_weight_kg)} for {order.customer_name}. This can&apos;t be undone. An inquiry it came from goes back to accepted.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Keep order</Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(order.id, {
                onSuccess: () => {
                  toast.success(`${order.order_number} deleted.`);
                  setOpen(false);
                },
                onError: (e) => toast.error(e.message),
              })
            }
          >
            {remove.isPending ? "Deleting…" : "Delete order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
