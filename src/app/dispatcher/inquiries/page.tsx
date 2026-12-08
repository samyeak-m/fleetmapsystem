"use client";
import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, ChevronRight, Inbox } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { HaulBadge, hours, km, tonnes } from "@/features/haul/parts";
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
            <Table className="min-w-[56rem] table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[20%]">Client</TableHead>
                  <TableHead className="w-[26%]">Load and route</TableHead>
                  <TableHead className="w-[21%]">Engine estimate</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-44 text-right 2xl:w-72">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((i) => {
                  const e = i.estimate;
                  const order = orders?.find((o) => o.id === i.order_id);
                  return (
                    <TableRow key={i.id} className="[&>td]:h-auto [&>td]:py-3.5 [&>td]:align-top [&>td]:whitespace-normal">
                      <TableCell>
                        <span className="block font-medium">{i.customer_name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          <span className="font-mono">{i.inquiry_number}</span>, received {formatDate(i.created_at)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="block font-medium">
                          {i.material}
                          <span className="font-normal text-muted-foreground">, {tonnes(i.weight_kg)}</span>
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {i.factory_name ?? "Unknown factory"}
                          <ArrowRight aria-label="to" className="mx-1 inline size-3 align-[-2px]" />
                          {i.project_name ?? "No site given"}
                        </span>
                        {i.needed_by ? <span className="mt-0.5 block text-xs text-muted-foreground">Needed by {formatDate(i.needed_by)}</span> : null}
                      </TableCell>
                      <TableCell>
                        {!e ? (
                          <span className="text-muted-foreground">No lane to price</span>
                        ) : !e.feasible ? (
                          <span className="text-destructive">Not feasible. {e.blockers[0]}</span>
                        ) : (
                          <>
                            <span className="block font-mono font-medium">{formatNPR(e.price_npr)}</span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {km(e.distance_km)}, {hours(e.total_hours)}
                              {e.transfers ? `, ${e.transfers} transfer${e.transfers === 1 ? "" : "s"}` : ""}
                            </span>
                            <ol aria-label="Truck chain" className="mt-1.5 flex flex-wrap items-center gap-1">
                              {e.truck_chain.map((c, k) => (
                                <li key={k} className="flex items-center gap-1">
                                  {k ? <ChevronRight aria-hidden className="size-3 text-muted-foreground" /> : null}
                                  <span className="rounded border border-border bg-muted/50 px-1.5 py-px text-[11px] font-medium">{CATEGORY_SHORT_LABEL[c]}</span>
                                </li>
                              ))}
                            </ol>
                          </>
                        )}
                      </TableCell>
                      <TableCell>
                        <HaulBadge status={i.status} label={INQUIRY_STATUS_LABEL} />
                        {i.response_note ? (
                          <span className="mt-1.5 line-clamp-2 text-xs text-muted-foreground" title={i.response_note}>{i.response_note}</span>
                        ) : null}
                        {order ? <span className="mt-1 block text-xs">Order {order.order_number}</span> : null}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap justify-end gap-2">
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
