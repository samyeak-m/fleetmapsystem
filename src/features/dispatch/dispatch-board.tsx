"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ClipboardCheck, History, Truck } from "lucide-react";
import type { Order } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { AssignVehicleDialog } from "@/features/create/create-dialogs";
import { useOrders, useVehicles } from "@/lib/api/hooks";
import {
  formatDate,
  formatNPR,
  formatNumber,
  unitLabel,
} from "@/lib/formatting";

const WAITING = ["confirmed", "awaiting_dispatch"];
const MOVING = ["assigned", "ready_for_pickup", "picked_up", "in_transit"];
const DONE = ["delivered", "failed_delivery", "cancelled"];

type SectionKey = "waiting" | "moving" | "done";

function Cargo({ o }: { o: Order }) {
  return (
    <>
      <span className="block font-medium">{o.productName}</span>
      <span className="block text-xs text-muted-foreground">
        {formatNumber(o.quantity)} {unitLabel(o.unit)}, {o.supplierName}
      </span>
    </>
  );
}

function Crew({ o }: { o: Order }) {
  if (!o.assignedVehicle)
    return <span className="text-muted-foreground">Not recorded</span>;
  return (
    <>
      <span className="block font-mono text-xs">
        {o.assignedVehicle.registration}
      </span>
      <span className="block text-xs text-muted-foreground">
        {o.assignedVehicle.typeLabel}
        {o.driverName ? `, ${o.driverName}` : ", no driver"}
      </span>
    </>
  );
}

function OrderRow({ o, children }: { o: Order; children: React.ReactNode }) {
  const router = useRouter();
  const to = `${usePathname()}/${encodeURIComponent(o.code)}`;
  return (
    <TableRow onClick={() => router.push(to)} className="cursor-pointer">
      <TableCell className="font-mono text-xs text-muted-foreground">
        <Link href={to} onClick={(e) => e.stopPropagation()} className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">
          {o.code}
        </Link>
      </TableCell>
      {children}
    </TableRow>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <Card className="gap-0 overflow-hidden">
      <CardHeader className="flex-row items-center gap-2 border-b py-4 [.border-b]:pb-4">
        <CardTitle>{title}</CardTitle>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
          {count}
        </span>
      </CardHeader>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}

export function DispatchBoard({
  title,
  description,
  sections = ["waiting", "moving"],
  driverName,
}: {
  title: string;
  description: string;
  sections?: SectionKey[];
  /** Limit the board to one driver's deliveries. */
  driverName?: string;
}) {
  const { data: all, isLoading } = useOrders();
  const orders = driverName != null ? all?.filter((o) => o.driverName === driverName) : all;
  const { data: vehicles } = useVehicles();
  const waiting = orders?.filter((o) => WAITING.includes(o.status)) ?? [];
  const moving = orders?.filter((o) => MOVING.includes(o.status)) ?? [];
  const done = (orders?.filter((o) => DONE.includes(o.status)) ?? []).sort(
    (a, b) =>
      (b.finishedAt ?? b.createdAt).localeCompare(a.finishedAt ?? a.createdAt),
  );
  const free = vehicles?.filter((v) => v.availability === "available").length;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader title={title} description={description} />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        action={
          sections.includes("done") ? undefined : (
            <div className="flex flex-wrap items-center gap-3">
              {free != null ? (
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Truck className="size-4" /> {free}{" "}
                  {free === 1 ? "vehicle" : "vehicles"} available
                </span>
              ) : null}
              {sections.includes("waiting") ? <AssignVehicleDialog /> : null}
            </div>
          )
        }
      />

      {sections.includes("waiting") ? (
        <Section title="Waiting for a vehicle" count={waiting.length}>
          {waiting.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {waiting.map((o) => (
                  <OrderRow key={o.id} o={o}>
                    <TableCell>
                      <Cargo o={o} />
                    </TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell>
                      <OrderStatusBadge status={o.status} />
                    </TableCell>
                    <TableCell className="cursor-default text-right" onClick={(e) => e.stopPropagation()}>
                      <AssignVehicleDialog order={o} />
                    </TableCell>
                  </OrderRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={<ClipboardCheck />}
              title="Nothing waiting"
              description="Confirmed orders appear here until a vehicle is assigned."
              className="m-4"
            />
          )}
        </Section>
      ) : null}

      {sections.includes("moving") ? (
        <Section title="Assigned and on the road" count={moving.length}>
          {moving.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {moving.map((o) => (
                  <OrderRow key={o.id} o={o}>
                    <TableCell>
                      <Cargo o={o} />
                    </TableCell>
                    <TableCell>
                      <Crew o={o} />
                    </TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell>
                      <OrderStatusBadge status={o.status} />
                    </TableCell>
                  </OrderRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={<Truck />}
              title="No active deliveries"
              className="m-4"
            />
          )}
        </Section>
      ) : null}

      {sections.includes("done") ? (
        <Section title="Finished deliveries" count={done.length}>
          {done.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Vehicle and driver</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Finished</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {done.map((o) => (
                  <OrderRow key={o.id} o={o}>
                    <TableCell>
                      <Cargo o={o} />
                    </TableCell>
                    <TableCell>
                      <Crew o={o} />
                    </TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(o.finishedAt)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {o.total == null ? "—" : formatNPR(o.total)}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={o.status} />
                    </TableCell>
                  </OrderRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={<History />}
              title="No finished deliveries yet"
              description="Delivered and failed deliveries are kept here."
              className="m-4"
            />
          )}
        </Section>
      ) : null}
    </div>
  );
}
