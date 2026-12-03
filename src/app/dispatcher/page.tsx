"use client";
import Link from "next/link";
import { ClipboardCheck, PackageCheck, Route, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/common/misc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders } from "@/lib/api/hooks";
import { unitLabel } from "@/lib/formatting";

const QUEUE = ["confirmed", "awaiting_dispatch", "quotation_received", "awaiting_buyer_approval"];

export default function DispatcherQueue() {
  const { data, isLoading } = useOrders();
  const queue = data?.filter((o) => QUEUE.includes(o.status)) ?? [];
  const inTransit = data?.filter((o) => o.status === "in_transit").length ?? 0;

  return (
    <div>
      <PageHeader
        title="Delivery queue"
        description="Confirmed orders awaiting route analysis and vehicle assignment."
        action={<Button asChild><Link href="/dispatcher/planning"><Route className="size-4" /> Plan a delivery</Link></Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="In queue" value={isLoading ? "—" : queue.length} icon={<ClipboardCheck />} />
        <StatCard label="In transit" value={inTransit} icon={<Route />} />
        <StatCard label="Delivered today" value={2} icon={<PackageCheck />} />
        <StatCard label="Exceptions" value={1} icon={<TriangleAlert />} />
      </div>

      <Card className="mt-6">
        <CardHeader className="border-b"><CardTitle>Queue</CardTitle></CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Order</TableHead><TableHead>Cargo</TableHead><TableHead>Destination</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {queue.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs">{o.code}</TableCell>
                    <TableCell><span className="font-medium">{o.productName}</span> · {o.quantity} {unitLabel(o.unit)}</TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" asChild><Link href="/dispatcher/planning">Analyse</Link></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">
        Assignments preserve history — every reassignment keeps the previous vehicle and the reason.
      </p>
    </div>
  );
}
