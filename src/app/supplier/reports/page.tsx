"use client";
import * as React from "react";
import { ChevronRight, Download, PackageOpen } from "lucide-react";
import type { Order, OrderStatus, Product } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/common/misc";
import { Kpi, KpiStrip } from "@/components/common/kpi";
import { RankedBars, TimeChart, formatValue } from "@/components/charts";
import { inRange, localDay, timeline, type DayRange } from "@/lib/reports/range";
import { DateRangeFilter, presetRange } from "@/features/reports/date-range";
import { sameItem } from "@/lib/logistics/source";
import { OrdersTable } from "@/components/logistics/orders-table";
import { ChartCard } from "@/features/overview/overview-dashboard";
import { day, downloadCsv, tally, type Dataset } from "@/features/reports/reports";
import { useOrders, useProducts, useQuotations } from "@/lib/api/hooks";
import { formatNumber, sentenceFromSnake } from "@/lib/formatting";
import { currentVersion, quotationState, type QuotationState } from "@/lib/quotations";
import { cn } from "@/lib/utils";

const ENQUIRY: OrderStatus[] = ["enquiry_submitted", "awaiting_supplier"];
const QUOTED: OrderStatus[] = ["quotation_received", "awaiting_buyer_approval"];
const BOOKED: OrderStatus[] = ["confirmed", "awaiting_dispatch", "assigned", "ready_for_pickup", "picked_up", "in_transit"];
const MISSED: OrderStatus[] = ["failed_delivery", "cancelled", "rejected"];

const PIPELINE: { label: string; statuses: OrderStatus[] }[] = [
  { label: "Enquiry", statuses: ENQUIRY },
  { label: "Quoted", statuses: QUOTED },
  { label: "In progress", statuses: BOOKED },
  { label: "Delivered", statuses: ["delivered"] },
];

const OUTCOMES: { state: QuotationState; label: string; dot: string }[] = [
  { state: "accepted", label: "Accepted", dot: "bg-success" },
  { state: "awaiting_buyer", label: "Awaiting buyer", dot: "bg-warning" },
  { state: "expired", label: "Expired", dot: "bg-muted-foreground/50" },
  { state: "rejected", label: "Rejected", dot: "bg-destructive" },
];

type Export = Omit<Dataset, "description">;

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

  const datasets: Export[] = [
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
        <Trend orders={orders} range={range} className="lg:col-span-2" />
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

function ExportMenu({ datasets }: { datasets: Export[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Download className="size-4" />
          Export CSV
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {datasets.map((d) => (
          <DropdownMenuItem key={d.key} disabled={!d.count} onSelect={d.download} className="justify-between">
            {d.title}
            <span className="text-xs text-muted-foreground tabular-nums">{plural(d.count, "row")}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Pipeline({ orders }: { orders: Order[] }) {
  const stages = PIPELINE.map((s) => {
    const rows = orders.filter((o) => s.statuses.includes(o.status));
    return { label: s.label, count: rows.length, value: sum(rows) };
  });
  const missed = orders.filter((o) => MISSED.includes(o.status));
  const most = Math.max(1, ...stages.map((s) => s.count));

  return (
    <section className="rounded-xl border border-border bg-card shadow-xs">
      <header className="flex items-baseline gap-2 border-b border-border px-5 py-3.5">
        <h3 className="text-sm font-semibold">Order pipeline</h3>
        <span className="text-sm text-muted-foreground tabular-nums">{orders.length}</span>
      </header>
      <div className="grid grid-cols-2 gap-px bg-border lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,0.8fr)]">
        {stages.map((s, i) => (
          <div key={s.label} className="relative min-w-0 bg-card px-4 py-4 sm:px-5">
            {i < stages.length - 1 ? (
              <ChevronRight aria-hidden className="absolute -right-2.5 top-1/2 z-10 hidden size-5 -translate-y-1/2 rounded-full border border-border bg-card p-0.5 text-muted-foreground lg:block" />
            ) : null}
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{formatNumber(s.count)}</p>
            <p className="text-xs text-muted-foreground tabular-nums">{s.value ? formatValue(s.value, "npr", true) : "Not priced"}</p>
            <div className="mt-3 h-1.5 bg-muted/70" title={`${s.label}: ${plural(s.count, "order")}`}>
              <div className="h-full rounded-r-[4px] bg-chart-1" style={{ width: `${(s.count / most) * 100}%` }} />
            </div>
          </div>
        ))}
        <div className="col-span-2 bg-card px-4 py-4 sm:px-5 lg:col-span-1">
          <p className="text-sm text-muted-foreground">Not delivered</p>
          <p className={cn("mt-1 font-display text-2xl font-bold tabular-nums", missed.length && "text-destructive")}>{formatNumber(missed.length)}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{missed.length ? formatValue(sum(missed), "npr", true) : "None"}</p>
        </div>
      </div>
    </section>
  );
}

const METRICS = [
  { key: "value", label: "Value", format: "npr" as const, of: (o: Order) => o.total ?? 0 },
  { key: "count", label: "Orders", format: "number" as const, of: () => 1 },
];

const categoryOf = (o: Order, products: Product[]) =>
  products.find((p) => sameItem(p, { name: o.productName, supplierName: o.supplierName }))?.categoryName ?? "Unlisted";

const GRAIN_TITLE = { day: "Orders by day", week: "Orders by week", month: "Orders by month" };

function Trend({ orders, range, className }: { orders: Order[]; range: DayRange; className?: string }) {
  const [metric, setMetric] = React.useState(METRICS[0]);
  const { grain, points } = React.useMemo(() => timeline(orders, (o) => o.createdAt, metric.of, range), [orders, metric, range]);
  const heading = GRAIN_TITLE[grain];
  const title = `${heading}, ${metric.key === "value" ? "value" : "count"}`;
  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 shadow-xs", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{heading}</h3>
        <div role="group" aria-label="Measure" className="inline-flex rounded-md border border-border p-0.5">
          {METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={m.key === metric.key}
              onClick={() => setMetric(m)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                m.key === metric.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </header>
      <div className="mt-4 min-h-0 flex-1">
        <TimeChart key={metric.key} points={points} format={metric.format} kind="column" label={title} minHeight={240} />
      </div>
    </section>
  );
}

function Quotations({ states, className }: { states: QuotationState[]; className?: string }) {
  const count = (s: QuotationState) => states.filter((x) => x === s).length;
  const decided = count("accepted") + count("rejected") + count("expired");
  return (
    <ChartCard title="Quotations" className={className}>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-3xl font-bold tabular-nums">{decided ? `${Math.round((count("accepted") / decided) * 100)}%` : "No data"}</span>
        <span className="text-sm text-muted-foreground">won of {plural(decided, "decided quote")}</span>
      </div>
      {states.length ? (
        <div className="mt-4 flex h-2 gap-0.5" role="img" aria-label={OUTCOMES.map((o) => `${o.label} ${count(o.state)}`).join(", ")}>
          {OUTCOMES.map((o) =>
            count(o.state) ? (
              <span key={o.state} className={cn("rounded-[2px]", o.dot)} style={{ flexGrow: count(o.state), flexBasis: 0 }} title={`${o.label}: ${count(o.state)}`} />
            ) : null,
          )}
        </div>
      ) : null}
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {OUTCOMES.map((o) => (
          <li key={o.state} className="flex items-center gap-2.5 py-2.5 text-sm">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", o.dot)} />
            <span className="flex-1">{o.label}</span>
            <span className="font-medium tabular-nums">{formatNumber(count(o.state))}</span>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}
