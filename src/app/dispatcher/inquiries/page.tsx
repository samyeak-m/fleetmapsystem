"use client";
import * as React from "react";
import { toast } from "sonner";
import { Inbox } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { HaulBadge, tonnes } from "@/features/haul/parts";
import { NewInquiryDialog, ReplyInquiryDialog } from "@/features/haul/dialogs";
import { useConvertInquiry, useHaulOrders, useInquiries } from "@/lib/api/haul-hooks";
import { formatDate, formatNPR } from "@/lib/formatting";
import { CATEGORY_SHORT_LABEL } from "@/lib/network/constants";
import { INQUIRY_STATUS_LABEL, type Inquiry, type InquiryStatus } from "@/lib/network/types";

const STATUSES = Object.keys(INQUIRY_STATUS_LABEL) as InquiryStatus[];

export default function InquiriesPage() {
  const { data, isLoading } = useInquiries();
  const { data: orders } = useHaulOrders();
  const convert = useConvertInquiry();
  const [filter, setFilter] = React.useState<InquiryStatus | "all">("all");
  const rows = data ?? [];
  const shown = filter === "all" ? rows : rows.filter((i) => i.status === filter);

  const toOrder = (i: Inquiry) =>
    convert.mutate(i.id, {
      onSuccess: ({ order }) => toast.success(`${i.inquiry_number} is now order ${order.order_number}.`),
      onError: (e) => toast.error(e.message),
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inquiries"
        description="Clients asking what a run would cost. Estimates are indicative: no truck is held until the inquiry becomes an order."
        action={<NewInquiryDialog />}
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
            ...STATUSES.map((s) => ({ key: s, label: INQUIRY_STATUS_LABEL[s], count: rows.filter((i) => i.status === s).length })),
          ]}
        />
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : !shown.length ? (
            <EmptyState icon={<Inbox />} title="No inquiries here" description="Log one when a client asks for a price." className="m-4" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Inquiry</TableHead>
                  <TableHead>Load</TableHead>
                  <TableHead>Engine estimate</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((i) => {
                  const e = i.estimate;
                  const order = orders?.find((o) => o.id === i.order_id);
                  return (
                    <TableRow key={i.id} className="align-top">
                      <TableCell className="max-w-64">
                        <span className="block font-mono text-xs text-muted-foreground">{i.inquiry_number}</span>
                        <span className="block font-medium">{i.customer_name}</span>
                        <span className="block text-xs text-muted-foreground">{i.project_name ?? "No site given"}</span>
                      </TableCell>
                      <TableCell className="max-w-56">
                        <span className="block">{i.material}</span>
                        <span className="block text-xs text-muted-foreground">
                          {tonnes(i.weight_kg)} from {i.factory_name ?? "an unknown factory"}
                          {i.needed_by ? `, needed by ${formatDate(i.needed_by)}` : ""}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-64">
                        {!e ? (
                          <span className="text-muted-foreground">No lane to price</span>
                        ) : !e.feasible ? (
                          <span className="text-destructive">Not feasible. {e.blockers[0]}</span>
                        ) : (
                          <>
                            <span className="block whitespace-nowrap font-mono font-medium">{formatNPR(e.price_npr)}</span>
                            <span className="block text-xs text-muted-foreground">
                              {e.truck_chain.map((c) => CATEGORY_SHORT_LABEL[c]).join(" then ")}, {e.distance_km} km
                            </span>
                          </>
                        )}
                      </TableCell>
                      <TableCell className="max-w-56">
                        <HaulBadge status={i.status} label={INQUIRY_STATUS_LABEL} />
                        {i.response_note ? <span className="mt-1 block text-xs text-muted-foreground">{i.response_note}</span> : null}
                        {order ? <span className="mt-1 block text-xs">Order {order.order_number}</span> : null}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <ReplyInquiryDialog inquiry={i} />
                          {!i.order_id && i.status !== "declined" && i.project_id && i.factory_id ? (
                            <Button size="sm" onClick={() => toOrder(i)} disabled={convert.isPending}>Convert to order</Button>
                          ) : null}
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
