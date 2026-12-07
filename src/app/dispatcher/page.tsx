"use client";
import Link from "next/link";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { ClipboardCheck, PackageCheck, Route, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";
import { ReportRoadDialog } from "@/features/create/create-dialogs";
import { useOrders } from "@/lib/api/hooks";
import { formatNumber, unitLabel } from "@/lib/formatting";

const QUEUE = ["confirmed", "awaiting_dispatch", "quotation_received", "awaiting_buyer_approval"];
const ICONS = { queue: <ClipboardCheck />, transit: <Route />, today: <PackageCheck />, exceptions: <TriangleAlert /> };

export default function DispatcherQueue() {
  const href = useWorkspaceHref();
  const { data, isLoading } = useOrders();
  const queue = data?.filter((o) => QUEUE.includes(o.status)) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery queue"
        description="Confirmed orders awaiting route analysis and vehicle assignment."
        action={
          <div className="flex flex-wrap gap-2">
            <ReportRoadDialog reporter="Dispatcher" variant="outline" />
            <Button asChild><Link href={href("/dispatcher/planning")}><Route className="size-4" /> Plan a delivery</Link></Button>
          </div>
        }
      />

      <OverviewDashboard role="dispatcher" icons={ICONS} />

      <Card className="gap-0 overflow-hidden">
        <CardHeader className="border-b py-4 [.border-b]:pb-4">
          <CardTitle>Queue</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : queue.length ? (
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
                {queue.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{o.code}</TableCell>
                    <TableCell>
                      <span className="block font-medium">{o.productName}</span>
                      <span className="block text-xs text-muted-foreground">{formatNumber(o.quantity)} {unitLabel(o.unit)}</span>
                    </TableCell>
                    <TableCell>{o.destinationDistrict}</TableCell>
                    <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" asChild><Link href={href(`/dispatcher/planning?order=${encodeURIComponent(o.code)}`)}>Analyse</Link></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState icon={<ClipboardCheck />} title="Queue is clear" description="New confirmed orders appear here for route analysis." className="m-4" />
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Assignments keep their history. Every reassignment records the previous vehicle and the reason.
      </p>
    </div>
  );
}
