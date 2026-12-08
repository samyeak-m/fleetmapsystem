"use client";
import Link from "next/link";
import { ArrowLeft, FileText, Package, UserRound, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { TableCard } from "@/components/common/table-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  OrderStatusBadge,
  QuotationStateBadge,
  StatusBadge,
} from "@/components/common/status-badge";
import { EmptyState, StatCard } from "@/components/common/misc";
import { RankedBars, SegmentBar, formatValue } from "@/components/charts";
import { ChartCard } from "@/features/overview/overview-dashboard";
import { CsvButton, day, downloadCsv, tally } from "@/features/reports/reports";
import { buyerReports, orderStage } from "@/features/buyers/report";
import { useOrders, useQuotations, useUsers } from "@/lib/api/hooks";
import { currentVersion, quotationState } from "@/lib/quotations";
import {
  formatDate,
  formatNPR,
  formatNumber,
  sentenceFromSnake,
  unitLabel,
} from "@/lib/formatting";

const back = (
  <Button asChild variant="outline">
    <Link href="/admin/buyers">
      <ArrowLeft className="size-4" />
      All buyers
    </Link>
  </Button>
);

export function BuyerReportView({ id }: { id: string }) {
  const users = useUsers().data;
  const orders = useOrders().data;
  const quotations = useQuotations().data;

  if (!users || !orders || !quotations) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const report = buyerReports(
    users.filter((u) => u.id === id),
    orders,
    quotations,
  )[0];
  if (!report) {
    return (
      <EmptyState
        icon={<UserRound />}
        title="Buyer not found"
        description="This account doesn't exist or isn't a buyer."
        action={back}
      />
    );
  }

  const { buyer, orders: own, quotations: quotes } = report;
  const committed = own.filter(
    (o) => orderStage(o.status) === "In progress" || o.status === "delivered",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={buyer.name}
        badge={
          <StatusBadge variant={buyer.active ? "success" : "muted"}>
            {buyer.active ? "Active" : "Suspended"}
          </StatusBadge>
        }
        description={`${buyer.email}. Orders, spend and quotations for this buyer.`}
        action={back}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Committed spend"
          value={formatValue(report.committedNpr, "npr", true)}
          sub={`${committed.length} confirmed or delivered orders`}
          icon={<Wallet />}
        />
        <StatCard
          label="Awaiting decision"
          value={formatValue(report.awaitingNpr, "npr", true)}
          sub="Quoted, not yet approved"
          icon={<Wallet />}
        />
        <StatCard
          label="Orders"
          value={own.length}
          sub={`${report.open} open, ${report.delivered} delivered, ${report.failed} failed`}
          icon={<Package />}
        />
        <StatCard
          label="Quotations"
          value={quotes.length}
          sub={`${report.quotesAccepted} accepted`}
          icon={<FileText />}
        />
      </div>

      {own.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title="Spend by supplier">
            {committed.length ? (
              <RankedBars
                items={tally(
                  committed,
                  (o) => o.supplierName,
                  (o) => o.total ?? 0,
                )}
                format="npr"
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                No confirmed orders yet.
              </p>
            )}
          </ChartCard>
          <ChartCard title="Orders by stage">
            <SegmentBar
              label="Orders by stage"
              parts={tally(own, (o) => orderStage(o.status))}
            />
          </ChartCard>
        </div>
      ) : null}

      <TableCard
        title="Orders"
        count={own.length}
        action={
          <CsvButton
            disabled={!own.length}
            onClick={() =>
              downloadCsv(`buyer-${buyer.id}-orders`, own, [
                ["Order", (o) => o.code],
                ["Product", (o) => o.productName],
                ["Supplier", (o) => o.supplierName],
                ["Quantity", (o) => o.quantity],
                ["Unit", (o) => unitLabel(o.unit)],
                ["Destination", (o) => o.destinationDistrict],
                ["Status", (o) => sentenceFromSnake(o.status)],
                ["Total (NPR)", (o) => o.total],
                ["Created", (o) => day(o.createdAt)],
              ])
            }
          />
        }
      >
        {!own.length ? (
          <EmptyState
            icon={<Package />}
            title="No orders yet"
            description="Orders appear here once this buyer sends an enquiry."
            className="m-4"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Quantity</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {own.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="whitespace-nowrap">
                    <span className="block font-mono text-xs">{o.code}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDate(o.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-normal max-w-64">
                    <span className="block truncate">{o.productName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {o.supplierName}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {formatNumber(o.quantity)} {unitLabel(o.unit)}
                  </TableCell>
                  <TableCell>{o.destinationDistrict}</TableCell>
                  <TableCell>
                    <OrderStatusBadge status={o.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-mono">
                    {o.total == null ? (
                      <span className="text-muted-foreground">Not priced</span>
                    ) : (
                      formatNPR(o.total)
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TableCard>

      <TableCard
        title="Quotations"
        count={quotes.length}
        action={
          <CsvButton
            disabled={!quotes.length}
            onClick={() =>
              downloadCsv(`buyer-${buyer.id}-quotations`, quotes, [
                ["Quotation", (q) => q.code],
                ["Product", (q) => q.productName],
                ["Version", (q) => q.currentVersion],
                ["State", (q) => sentenceFromSnake(quotationState(q))],
                ["Valid until", (q) => day(currentVersion(q).validUntil)],
                ["Total (NPR)", (q) => currentVersion(q).total],
              ])
            }
          />
        }
      >
        {!quotes.length ? (
          <EmptyState
            icon={<FileText />}
            title="No quotations yet"
            description="Quotations appear here once a supplier prices this buyer's enquiry."
            className="m-4"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quotation</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Valid until</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {quotes.map((q) => {
                const v = currentVersion(q);
                return (
                  <TableRow key={q.id}>
                    <TableCell className="whitespace-nowrap">
                      <span className="block font-mono text-xs">{q.code}</span>
                      <span className="block text-xs text-muted-foreground">
                        Version {v.version}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-64 truncate">
                      {q.productName}
                    </TableCell>
                    <TableCell>
                      <QuotationStateBadge state={quotationState(q)} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(v.validUntil)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono">
                      {formatNPR(v.total)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </TableCard>
    </div>
  );
}
