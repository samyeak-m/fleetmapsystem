"use client";
import Link from "next/link";
import { ArrowLeft, PackageSearch } from "lucide-react";
import type { Order } from "@/types";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { useOrder, useVehiclePositions } from "@/lib/api/hooks";
import { ACTIVE, ValleyTracking, useNow, type Row } from "@/features/tracking/valley-tracking";
import { formatDate, formatDateTime, formatNPR, formatNumber, unitLabel } from "@/lib/formatting";

const total = (o: Order) => (o.total == null ? "Awaiting quote" : formatNPR(o.total));

const TRACKING_NOTE: Partial<Record<Order["status"], string>> = {
  enquiry_submitted: "Live tracking starts once the order is confirmed and a vehicle is assigned.",
  awaiting_supplier: "Live tracking starts once the order is confirmed and a vehicle is assigned.",
  quotation_received: "Live tracking starts once the order is confirmed and a vehicle is assigned.",
  awaiting_buyer_approval: "Live tracking starts once the order is confirmed and a vehicle is assigned.",
  confirmed: "Live tracking starts once dispatch assigns a vehicle.",
  awaiting_dispatch: "Live tracking starts once dispatch assigns a vehicle.",
};

export function OrderDetail({ code, listPath, listLabel = "Orders" }: { code: string; listPath: string; listLabel?: string }) {
  const href = useWorkspaceHref();
  const { data: order, isLoading } = useOrder(code);
  const { data: positions } = useVehiclePositions();
  const now = useNow(10_000);

  const back = (
    <Link href={href(listPath)} className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
      <ArrowLeft className="size-4" />
      {listLabel}
    </Link>
  );

  if (isLoading) return <Skeleton className="h-[560px] rounded-lg" />;
  if (!order) {
    return (
      <div className="space-y-4">
        {back}
        <EmptyState icon={<PackageSearch />} title="Order not found" description={`There is no order ${code}.`} />
      </div>
    );
  }

  if (ACTIVE.includes(order.status)) {
    const position = order.assignedVehicle ? positions?.find((p) => p.vehicleId === order.assignedVehicle!.id) : undefined;
    return (
      <div className="space-y-4">
        {back}
        <ValleyTracking
          order={order}
          position={position}
          now={now}
          extra={[
            ["Ordered", formatDate(order.createdAt)],
            ["Destination", order.destinationDistrict],
            ["Total", <span key="total" className="font-mono">{total(order)}</span>],
          ]}
        />
      </div>
    );
  }

  const rows: Row[] = [
    ["Product", order.productName],
    ["Supplier", order.supplierName],
    ["Quantity", `${formatNumber(order.quantity)} ${unitLabel(order.unit)}`],
    ["Destination", order.destinationDistrict],
    ["Ordered", formatDate(order.createdAt)],
    ["Total", <span key="total" className="font-mono">{total(order)}</span>],
    ...(order.assignedVehicle ? [["Vehicle", `${order.assignedVehicle.registration}, ${order.assignedVehicle.typeLabel.toLowerCase()}`] as Row] : []),
    ...(order.driverName ? [["Driver", order.driverName] as Row] : []),
    ...(order.finishedAt ? [[order.status === "delivered" ? "Delivered" : "Closed", formatDateTime(order.finishedAt)] as Row] : []),
  ];
  const note = TRACKING_NOTE[order.status];

  return (
    <div className="space-y-4">
      {back}
      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
        <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-4 py-2.5">
          <span className="font-mono text-sm font-semibold">{order.code}</span>
          <OrderStatusBadge status={order.status} />
          <h2 className="min-w-0 truncate font-semibold">
            {order.productName}, {formatNumber(order.quantity)} {unitLabel(order.unit)}
          </h2>
        </header>
        <dl className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(([k, v]) => (
            <div key={k} className="min-w-0 bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 text-sm font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
    </div>
  );
}
