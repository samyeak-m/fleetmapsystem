"use client";
import * as React from "react";
import Link from "next/link";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { toast } from "sonner";
import { ArrowRight, Package, Trash2 } from "lucide-react";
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
import { cn } from "@/lib/utils";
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
            <Table className="min-w-[56rem] table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[20%] 2xl:w-[24%]">Client</TableHead>
                  <TableHead>Lane</TableHead>
                  <TableHead className="w-[20%] 2xl:w-[24%]">Load</TableHead>
                  <TableHead className="w-44">Status</TableHead>
                  <TableHead className="w-56 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((o) => {
                  const materials = o.items.map((i) => i.material_name).join(", ");
                  return (
                    <TableRow key={o.id} className="[&>td]:h-auto [&>td]:py-3.5 [&>td]:align-top [&>td]:whitespace-normal">
                      <TableCell>
                        <span className="block font-medium">{o.customer_name}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="font-mono">{o.order_number}</span>
                          {o.priority !== "standard" ? (
                            <span className={cn("rounded px-1.5 py-px font-medium", o.priority === "critical" ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-warning")}>
                              {PRIORITY_LABEL[o.priority]} priority
                            </span>
                          ) : null}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">
                        {o.factory_name}
                        <ArrowRight aria-label="to" className="mx-1 inline size-3.5 align-[-2px] text-muted-foreground" />
                        <span className="text-muted-foreground">{o.project_name}</span>
                      </TableCell>
                      <TableCell>
                        <span className="block font-mono font-medium">{tonnes(o.total_weight_kg)}</span>
                        <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground" title={materials}>{materials}</span>
                      </TableCell>
                      <TableCell>
                        <HaulBadge status={o.status} label={ORDER_STATUS_LABEL} />
                        <span className="mt-1.5 block text-xs text-muted-foreground">Needed by {formatDate(o.expected_delivery_date)}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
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
                  );
                })}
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
