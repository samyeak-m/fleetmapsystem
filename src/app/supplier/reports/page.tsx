"use client";
import * as React from "react";
import { PackageOpen } from "lucide-react";
import type { Order, Product } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { Kpi, KpiStrip } from "@/components/common/kpi";
import { RankedBars, formatValue } from "@/components/charts";
import { inRange, localDay, type DayRange } from "@/lib/reports/range";
import { DateRangeFilter, presetRange } from "@/features/reports/date-range";
import { sameItem } from "@/lib/logistics/source";
import { OrdersTable } from "@/components/logistics/orders-table";
import { ChartCard } from "@/features/overview/overview-dashboard";
import { BOOKED, ENQUIRY, ExportMenu, MISSED, OutcomeCard, PIPELINE, StageStrip, TrendCard, day, downloadCsv, tally, type Dataset, type TrendMetric } from "@/features/reports/reports";
import { useOrders, useProducts, useQuotations } from "@/lib/api/hooks";
import { formatNumber, sentenceFromSnake } from "@/lib/formatting";
import { currentVersion, quotationState, type QuotationState } from "@/lib/quotations";


const OUTCOMES: { state: QuotationState; label: string; dot: string }[] = [
  { state: "accepted", label: "Accepted", dot: "bg-success" },
  { state: "awaiting_buyer", label: "Awaiting buyer", dot: "bg-warning" },
  { state: "expired", label: "Expired", dot: "bg-muted-foreground/50" },
  { state: "rejected", label: "Rejected", dot: "bg-destructive" },
];

const sum = (xs: { total: number | null }[]) => xs.reduce((a, o) => a + (o.total ?? 0), 0);
const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;

export default function SupplierReportsPage() {
  const allOrders = useOrders().data;
  const allQuotations = useQuotations().data;
  const products = useProducts({ perPage: 100 }).data?.items;
  const [today] = React.useState(() => localDay(Date.now()));
  const [range, setRange] = React.useState<DayRange>(() => presetRange("30", today, today));

  if (!allOrders || !allQuotations || !products) {
    return (
      <div className="space-y-5">
        <PageHeader title="Sales reports" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const sentOn = (q: (typeof allQuotations)[number]) => q.versions[0]?.createdAt ?? "";
  const earliest = [today, ...allOrders.map((o) => localDay(o.createdAt)), ...allQuotations.filter(sentOn).map((q) => localDay(sentOn(q)))].sort()[0];
  const orders = allOrders.filter((o) => inRange(o.createdAt, range));
  const quotations = allQuotations.filter((q) => inRange(sentOn(q), range));
  const span = `${range.from}-to-${range.to}`;
  const delivered = orders.filter((o) => o.status === "delivered");
  const booked = orders.filter((o) => BOOKED.includes(o.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const failed = orders.filter((o) => o.status === "failed_delivery").length;
  const finished = delivered.length + failed;
  const enquiries = orders.filter((o) => ENQUIRY.includes(o.status)).length;

  const datasets: Dataset[] = [
    {
      key: "orders", title: "Orders", count: orders.length,
      download: () =>
        downloadCsv(`sales-orders-${span}`, orders, [
          ["Order", (o) => o.code], ["Product", (o) => o.productName], ["Quantity", (o) => o.quantity], ["Unit", (o) => o.unit],
          ["Destination", (o) => o.destinationDistrict], ["Status", (o) => sentenceFromSnake(o.status)],
          ["Total (NPR)", (o) => o.total], ["Created", (o) => day(o.createdAt)], ["Finished", (o) => (o.finishedAt ? day(o.finishedAt) : "")],
        ]),
    },
    {
      key: "quotations", title: "Quotations", count: quotations.length,
      download: () =>
        downloadCsv(`quotations-${span}`, quotations, [
          ["Quotation", (q) => q.code], ["Product", (q) => q.productName], ["Quantity", (q) => q.quantity], ["Unit", (q) => q.unit],
          ["Destination", (q) => q.destinationDistrict], ["Version", (q) => q.currentVersion],
          ["Total (NPR)", (q) => currentVersion(q).total], ["Valid until", (q) => day(currentVersion(q).validUntil)],
          ["Status", (q) => sentenceFromSnake(quotationState(q))],
        ]),
    },
    {
      key: "products", title: "Products", count: products.length,
      download: () =>
        downloadCsv("products", products, [
          ["Product", (p) => p.name], ["Category", (p) => p.categoryName], ["Warehouse", (p) => p.warehouseName],
          ["Price (NPR)", (p) => p.price], ["Unit", (p) => p.unit], ["Minimum order", (p) => p.minOrderQty],
          ["Stock level", (p) => sentenceFromSnake(p.availability)],
        ]),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales reports"
        action={
          <div className="flex flex-wrap items-start gap-2">
            <DateRangeFilter value={range} onChange={setRange} earliest={earliest} today={today} />
            <ExportMenu datasets={datasets} />
          </div>
        }
      />

      <KpiStrip>
        <Kpi label="Delivered sales" value={formatValue(sum(delivered), "npr", true)} note={plural(delivered.length, "order")} />
        <Kpi label="Order book" value={formatValue(sum(booked), "npr", true)} note={`${plural(booked.length, "order")} not yet delivered`} />
        <Kpi label="Enquiries to answer" value={formatNumber(enquiries)} note={enquiries ? "Buyers waiting for a price" : "All answered"} tone={enquiries ? "warning" : undefined} />
        <Kpi
          label="Delivery success"
          value={finished ? `${Math.round((delivered.length / finished) * 100)}%` : "No data"}
          note={`${formatNumber(delivered.length)} of ${plural(finished, "finished delivery", "finished deliveries")}`}
        />
      </KpiStrip>

      <Pipeline orders={orders} />

      <div className="grid gap-4 lg:grid-cols-3">
        <TrendCard noun="Orders" items={orders} at={createdAt} metrics={METRICS} range={range} className="lg:col-span-2" />
        <Quotations states={quotations.map((q) => quotationState(q))} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Sales by product">
          {delivered.length ? (
            <RankedBars items={tally(delivered, (o) => o.productName, (o) => o.total ?? 0)} format="npr" />
          ) : (
            <p className="text-sm text-muted-foreground">No delivered orders in this period.</p>
          )}
        </ChartCard>
        <ChartCard title="Sales by category">
          {delivered.length ? (
            <RankedBars items={tally(delivered, (o) => categoryOf(o, products), (o) => o.total ?? 0)} format="npr" />
          ) : (
            <p className="text-sm text-muted-foreground">No delivered orders in this period.</p>
          )}
        </ChartCard>
        <ChartCard title="Orders by destination">
          {orders.length ? (
            <RankedBars items={tally(orders, (o) => o.destinationDistrict)} format="number" />
          ) : (
            <p className="text-sm text-muted-foreground">No orders in this period.</p>
          )}
        </ChartCard>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        <header className="flex items-baseline gap-2 border-b border-border px-5 py-3.5">
          <h3 className="text-sm font-semibold">Open orders</h3>
          <span className="text-sm text-muted-foreground tabular-nums">{booked.length}</span>
        </header>
        {booked.length ? (
          <OrdersTable orders={booked} detailPath="/supplier/orders" />
        ) : (
          <EmptyState icon={<PackageOpen />} title="No open orders" description="Confirmed orders from this period show here until they are delivered." className="m-4" />
        )}
      </section>
    </div>
  );
}

const METRICS: TrendMetric<Order>[] = [
  { key: "value", label: "Value", format: "npr", of: (o) => o.total ?? 0 },
  { key: "count", label: "Orders", format: "number", of: () => 1 },
];
const createdAt = (o: Order) => o.createdAt;

const categoryOf = (o: Order, products: Product[]) =>
  products.find((p) => sameItem(p, { name: o.productName, supplierName: o.supplierName }))?.categoryName ?? "Unlisted";

function Pipeline({ orders }: { orders: Order[] }) {
  const missed = orders.filter((o) => MISSED.includes(o.status));
  return (
    <StageStrip
      title="Order pipeline"
      total={orders.length}
      stages={PIPELINE.map((st) => {
        const rows = orders.filter((o) => st.statuses.includes(o.status));
        const value = sum(rows);
        return { label: st.label, count: rows.length, note: value ? formatValue(value, "npr", true) : "Not priced" };
      })}
      tail={{ label: "Not delivered", count: missed.length, note: missed.length ? formatValue(sum(missed), "npr", true) : "None" }}
    />
  );
}

function Quotations({ states, className }: { states: QuotationState[]; className?: string }) {
  const count = (s: QuotationState) => states.filter((x) => x === s).length;
  const decided = count("accepted") + count("rejected") + count("expired");
  return (
    <OutcomeCard
      title="Quotations"
      className={className}
      rate={decided ? `${Math.round((count("accepted") / decided) * 100)}%` : "No data"}
      rateNote={`won of ${plural(decided, "decided quote")}`}
      parts={OUTCOMES.map((o) => ({ label: o.label, count: count(o.state), dot: o.dot }))}
    />
  );
}
