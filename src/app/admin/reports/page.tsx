"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleCheck } from "lucide-react";
import type { Order, PlatformUser, RoadConditionReport, Vehicle } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { Kpi, KpiStrip } from "@/components/common/kpi";
import { RankedBars, SegmentBar, formatValue } from "@/components/charts";
import { ChartCard } from "@/features/overview/overview-dashboard";
import { DateRangeFilter, presetRange } from "@/features/reports/date-range";
import {
  BOOKED,
  ExportMenu,
  MISSED,
  OutcomeCard,
  PIPELINE,
  StageStrip,
  TrendCard,
  day,
  downloadCsv,
  tally,
  type Dataset,
  type TrendMetric,
} from "@/features/reports/reports";
import { useOrders, useRoadConditions, useSuppliers, useUsers, useVehicles } from "@/lib/api/hooks";
import { useClientBook, useHaulDeliveries, useHaulOrders, useInquiries, useNetwork } from "@/lib/api/haul-hooks";
import type { HaulDelivery, HaulOrder } from "@/lib/api/haul-types";
import { formatDate, formatNumber, sentenceFromSnake } from "@/lib/formatting";
import { CATEGORY_SHORT_LABEL, CONDITION_LABEL, DELIVERY_STATUS_LABEL } from "@/lib/network/constants";
import { INQUIRY_STATUS_LABEL, type DeliveryStatus, type Inquiry, type RoadCondition, type RoadSegment } from "@/lib/network/types";
import { inRange, localDay, type DayRange } from "@/lib/reports/range";
import { cn } from "@/lib/utils";

type Tab = "marketplace" | "haulage";

const yesNo = (b: boolean) => (b ? "Yes" : "No");
const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "No data");
const npr = (v: number) => formatValue(v, "npr", true);
const sum = <T,>(xs: T[], of: (t: T) => number) => xs.reduce((a, x) => a + of(x), 0);
const none = (what: string) => <p className="text-sm text-muted-foreground">No {what} in this period.</p>;

const CONDITIONS: RoadCondition[] = ["good", "caution", "difficult", "blocked"];
const MOVING: DeliveryStatus[] = ["loading", "in_transit", "at_transfer_point", "transferring"];

export default function AdminReportsPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-[600px] rounded-xl" />}>
      <Reports />
    </React.Suspense>
  );
}

function Reports() {
  const router = useRouter();
  const pathname = usePathname();
  const tab: Tab = useSearchParams().get("tab") === "haulage" ? "haulage" : "marketplace";
  const [today] = React.useState(() => localDay(Date.now()));
  const [range, setRange] = React.useState<DayRange>(() => presetRange("90", today, today));

  const orders = useOrders().data;
  const vehicles = useVehicles().data;
  const roads = useRoadConditions().data;
  const suppliers = useSuppliers().data;
  const users = useUsers().data;
  const deliveries = useHaulDeliveries().data;
  const haulOrders = useHaulOrders().data;
  const inquiries = useInquiries().data;
  const clients = useClientBook().data;
  const network = useNetwork().data;

  if (!orders || !vehicles || !roads || !suppliers || !users || !deliveries || !haulOrders || !inquiries || !clients || !network) {
    return (
      <div className="space-y-5">
        <PageHeader title="Reports" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const earliest = [today, ...orders.map((o) => localDay(o.createdAt)), ...deliveries.map((d) => localDay(d.created_at)), ...inquiries.map((i) => localDay(i.created_at))].sort()[0];
  const span = `${range.from}-to-${range.to}`;
  const mOrders = orders.filter((o) => inRange(o.createdAt, range));
  const hDeliveries = deliveries.filter((d) => inRange(d.created_at, range));
  const hOrders = haulOrders.filter((o) => inRange(o.created_at, range));
  const hInquiries = inquiries.filter((i) => inRange(i.created_at, range));

  const datasets: Dataset[] =
    tab === "marketplace"
      ? [
          {
            key: "orders", title: "Orders", count: mOrders.length,
            download: () =>
              downloadCsv(`orders-${span}`, mOrders, [
                ["Order", (o) => o.code], ["Product", (o) => o.productName], ["Supplier", (o) => o.supplierName],
                ["Quantity", (o) => o.quantity], ["Unit", (o) => o.unit], ["Destination", (o) => o.destinationDistrict],
                ["Status", (o) => sentenceFromSnake(o.status)], ["Total (NPR)", (o) => o.total],
                ["Vehicle", (o) => o.assignedVehicle?.registration], ["Driver", (o) => o.driverName], ["Created", (o) => day(o.createdAt)],
              ]),
          },
          {
            key: "vehicles", title: "Vehicles", count: vehicles.length,
            download: () =>
              downloadCsv("vehicles", vehicles, [
                ["Registration", (v) => v.registration], ["Type", (v) => v.typeLabel], ["Make", (v) => v.make], ["Model", (v) => v.model],
                ["Provider", (v) => v.providerName], ["Max payload (kg)", (v) => v.maxPayloadKg],
                ["Fuel loaded (L/100 km)", (v) => v.loadedFuelPer100], ["Fuel empty (L/100 km)", (v) => v.emptyFuelPer100],
                ["Availability", (v) => sentenceFromSnake(v.availability)], ["Verified", (v) => yesNo(v.verified)],
              ]),
          },
          {
            key: "road-reports", title: "Road reports", count: roads.length,
            download: () =>
              downloadCsv("road-reports", roads, [
                ["Road", (r) => r.roadName], ["Condition", (r) => sentenceFromSnake(r.condition)], ["Severity", (r) => sentenceFromSnake(r.severity)],
                ["Reporter", (r) => r.reporter], ["Reported", (r) => day(r.reportedAt)], ["Verified", (r) => yesNo(r.verified)],
                ["Confidence", (r) => sentenceFromSnake(r.confidence)], ["State", (r) => sentenceFromSnake(r.state)],
                ["Expected to clear", (r) => (r.expectedExpiry ? day(r.expectedExpiry) : "")],
              ]),
          },
          {
            key: "suppliers", title: "Suppliers", count: suppliers.length,
            download: () =>
              downloadCsv("suppliers", suppliers, [
                ["Supplier", (s) => s.name], ["District", (s) => s.district], ["Verified", (s) => yesNo(s.verified)],
                ["Rating", (s) => s.rating], ["Products", (s) => s.productCount],
              ]),
          },
          {
            key: "users", title: "Users", count: users.length,
            download: () =>
              downloadCsv("users", users, [["Name", (u) => u.name], ["Email", (u) => u.email], ["Role", (u) => sentenceFromSnake(u.role)], ["Active", (u) => yesNo(u.active)]]),
          },
        ]
      : [
          {
            key: "deliveries", title: "Deliveries", count: hDeliveries.length,
            download: () =>
              downloadCsv(`deliveries-${span}`, hDeliveries, [
                ["Delivery", (d) => d.delivery_number], ["Order", (d) => d.order_number], ["Client", (d) => d.customer_name], ["Site", (d) => d.project_name],
                ["Status", (d) => DELIVERY_STATUS_LABEL[d.status]], ["Tonnes", (d) => d.total_weight_kg / 1000], ["Legs", (d) => d.legs.length],
                ["Quoted (NPR)", (d) => d.quoted_price_npr], ["Cost (NPR)", (d) => d.estimated_cost_npr], ["Created", (d) => day(d.created_at)],
              ]),
          },
          {
            key: "haul-orders", title: "Haulage orders", count: hOrders.length,
            download: () =>
              downloadCsv(`haulage-orders-${span}`, hOrders, [
                ["Order", (o) => o.order_number], ["Client", (o) => o.customer_name], ["Site", (o) => o.project_name], ["Factory", (o) => o.factory_name],
                ["Status", (o) => sentenceFromSnake(o.status)], ["Priority", (o) => sentenceFromSnake(o.priority)], ["Tonnes", (o) => o.total_weight_kg / 1000],
                ["Due", (o) => (o.expected_delivery_date ? day(o.expected_delivery_date) : "")], ["Created", (o) => day(o.created_at)],
              ]),
          },
          {
            key: "inquiries", title: "Inquiries", count: hInquiries.length,
            download: () =>
              downloadCsv(`inquiries-${span}`, hInquiries, [
                ["Inquiry", (i) => i.inquiry_number], ["Client", (i) => i.customer_name], ["Material", (i) => i.material], ["Tonnes", (i) => i.weight_kg / 1000],
                ["Status", (i) => INQUIRY_STATUS_LABEL[i.status]], ["Estimate (NPR)", (i) => i.estimate?.price_npr], ["Created", (i) => day(i.created_at)],
              ]),
          },
          {
            key: "clients", title: "Client book", count: clients.length,
            download: () =>
              downloadCsv("client-book", clients, [
                ["Client", (c) => c.customer.name], ["Sites", (c) => c.projects.length], ["Orders", (c) => c.order_count], ["Open orders", (c) => c.open_order_count],
                ["Deliveries", (c) => c.delivery_count], ["Tonnes ordered", (c) => c.tonnes_ordered], ["Billed (NPR)", (c) => c.billed_npr],
              ]),
          },
        ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        action={
          <div className="flex flex-wrap items-start gap-2">
            <CountTabs
              label="Report"
              value={tab}
              onChange={(k) => router.replace(k === "haulage" ? `${pathname}?tab=haulage` : pathname, { scroll: false })}
              tabs={[
                { key: "marketplace", label: "Marketplace", count: mOrders.length },
                { key: "haulage", label: "Haulage", count: hDeliveries.length },
              ]}
            />
            <DateRangeFilter value={range} onChange={setRange} earliest={earliest} today={today} />
            <ExportMenu datasets={datasets} />
          </div>
        }
      />
      {tab === "marketplace" ? (
        <Marketplace orders={mOrders} vehicles={vehicles} roads={roads} users={users} range={range} />
      ) : (
        <Haulage
          deliveries={hDeliveries}
          allDeliveries={deliveries}
          orders={haulOrders}
          inquiries={hInquiries}
          segments={network.segments}
          range={range}
          today={today}
        />
      )}
    </div>
  );
}

const REPORT_STATES: RoadConditionReport["state"][] = ["active_closure", "unverified", "current", "historical", "expired"];
const REPORT_DOT: Record<RoadConditionReport["state"], string> = {
  active_closure: "bg-destructive",
  unverified: "bg-warning",
  current: "bg-success",
  historical: "bg-muted-foreground/50",
  expired: "bg-muted-foreground/30",
};
const CONDITION_DOT: Record<RoadCondition, string> = { good: "bg-success", caution: "bg-warning", difficult: "bg-destructive", blocked: "bg-foreground" };

const ORDER_METRICS: TrendMetric<Order>[] = [
  { key: "value", label: "Value", format: "npr", of: (o) => o.total ?? 0 },
  { key: "count", label: "Orders", format: "number", of: () => 1 },
];
const orderAt = (o: Order) => o.createdAt;
const AVAILABILITY_DOT: Record<Vehicle["availability"], string> = {
  available: "bg-success",
  reserved: "bg-chart-4",
  assigned: "bg-chart-3",
  on_delivery: "bg-chart-1",
  under_maintenance: "bg-warning",
  inactive: "bg-muted-foreground/50",
};

function Marketplace({
  orders,
  vehicles,
  roads,
  users,
  range,
}: {
  orders: Order[];
  vehicles: Vehicle[];
  roads: RoadConditionReport[];
  users: PlatformUser[];
  range: DayRange;
}) {
  const value = (o: Order) => o.total ?? 0;
  const delivered = orders.filter((o) => o.status === "delivered");
  const booked = orders.filter((o) => BOOKED.includes(o.status));
  const failed = orders.filter((o) => o.status === "failed_delivery").length;
  const missed = orders.filter((o) => MISSED.includes(o.status));
  const priced = orders.filter((o) => o.total != null);
  const free = vehicles.filter((v) => v.availability === "available").length;

  return (
    <>
      <KpiStrip>
        <Kpi label="Delivered sales" value={npr(sum(delivered, value))} note={plural(delivered.length, "order")} />
        <Kpi label="Order book" value={npr(sum(booked, value))} note={`${plural(booked.length, "order")} not yet delivered`} />
        <Kpi label="Average order" value={priced.length ? npr(sum(priced, value) / priced.length) : "No data"} note={`Across ${plural(priced.length, "priced order")}`} />
        <Kpi label="Delivery success" value={pct(delivered.length, delivered.length + failed)} note={`${formatNumber(delivered.length)} of ${plural(delivered.length + failed, "finished delivery", "finished deliveries")}`} />
      </KpiStrip>

      <StageStrip
        title="Order pipeline"
        total={orders.length}
        stages={PIPELINE.map((st) => {
          const rows = orders.filter((o) => st.statuses.includes(o.status));
          return { label: st.label, count: rows.length, note: sum(rows, value) ? npr(sum(rows, value)) : "Not priced" };
        })}
        tail={{ label: "Not delivered", count: missed.length, note: missed.length ? npr(sum(missed, value)) : "None" }}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <TrendCard noun="Orders" items={orders} at={orderAt} metrics={ORDER_METRICS} range={range} className="lg:col-span-2" />
        <OutcomeCard
          title="Fleet today"
          rate={`${formatNumber(free)} of ${formatNumber(vehicles.length)}`}
          rateNote="trucks free to book"
          parts={tally(vehicles, (v) => v.availability).map((p) => ({ label: sentenceFromSnake(p.label), count: p.value, dot: AVAILABILITY_DOT[p.label as Vehicle["availability"]] }))}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Value by supplier">{priced.length ? <RankedBars items={tally(priced, (o) => o.supplierName, value)} format="npr" /> : none("priced orders")}</ChartCard>
        <ChartCard title="Top products">{priced.length ? <RankedBars items={tally(priced, (o) => o.productName, value).slice(0, 6)} format="npr" /> : none("priced orders")}</ChartCard>
        <ChartCard title="Orders by destination">{orders.length ? <RankedBars items={tally(orders, (o) => o.destinationDistrict)} format="number" /> : none("orders")}</ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <OutcomeCard
          title="Road reports"
          rate={formatNumber(roads.filter((r) => r.state === "active_closure" || r.state === "unverified").length)}
          rateNote="need attention"
          parts={REPORT_STATES.map((st) => ({ label: sentenceFromSnake(st), count: roads.filter((r) => r.state === st).length, dot: REPORT_DOT[st] }))}
        />
        <ChartCard title="Accounts by role">
          <SegmentBar label="Accounts by role" parts={tally(users, (u) => sentenceFromSnake(u.role))} />
        </ChartCard>
      </div>
    </>
  );
}

const DELIVERY_METRICS: TrendMetric<HaulDelivery>[] = [
  { key: "revenue", label: "Revenue", format: "npr", of: (d) => d.quoted_price_npr ?? 0 },
  { key: "count", label: "Deliveries", format: "number", of: () => 1 },
];
const deliveryAt = (d: HaulDelivery) => d.created_at;
const INQUIRY_DOT: Record<Inquiry["status"], string> = { new: "bg-chart-1", quoted: "bg-warning", accepted: "bg-chart-4", converted: "bg-success", declined: "bg-destructive" };

function Haulage({
  deliveries,
  allDeliveries,
  orders,
  inquiries,
  segments,
  range,
  today,
}: {
  deliveries: HaulDelivery[];
  allDeliveries: HaulDelivery[];
  orders: HaulOrder[];
  inquiries: Inquiry[];
  segments: RoadSegment[];
  range: DayRange;
  today: string;
}) {
  const orderOf = React.useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);
  const quoted = (d: HaulDelivery) => d.quoted_price_npr ?? 0;
  const revenue = sum(deliveries, quoted);
  const costed = deliveries.filter((d) => d.quoted_price_npr != null && d.estimated_cost_npr != null);
  const margin = sum(costed, (d) => d.quoted_price_npr! - d.estimated_cost_npr!);
  const done = deliveries.filter((d) => d.status === "delivered");
  const arrivedOn = (d: HaulDelivery) => d.legs.map((l) => l.completed_at).filter(Boolean).sort().at(-1) ?? null;
  const dated = done.filter((d) => orderOf.get(d.order_id)?.expected_delivery_date && arrivedOn(d));
  const onTime = dated.filter((d) => localDay(arrivedOn(d)!) <= orderOf.get(d.order_id)!.expected_delivery_date!.slice(0, 10)).length;

  const due = (d: HaulDelivery) => orderOf.get(d.order_id)?.expected_delivery_date?.slice(0, 10) ?? null;
  const attention = allDeliveries
    .filter((d) => d.status !== "delivered" && (d.status === "delayed" || (due(d) !== null && due(d)! < today)))
    .sort((a, b) => (due(a) ?? "9").localeCompare(due(b) ?? "9"));

  const legs = deliveries.flatMap((d) => d.legs);
  const decided = inquiries.filter((i) => ["accepted", "converted", "declined"].includes(i.status));
  const won = decided.filter((i) => i.status !== "declined").length;
  const roadKm = (c: RoadCondition) => sum(segments.filter((s) => s.road_condition === c), (s) => s.distance_km);

  return (
    <>
      <KpiStrip>
        <Kpi label="Haulage revenue" value={npr(revenue)} note={`Quoted on ${plural(deliveries.length, "delivery", "deliveries")}`} />
        <Kpi label="Margin" value={costed.length ? npr(margin) : "No data"} note={costed.length ? `${pct(margin, sum(costed, quoted))} of quoted price` : "No costed deliveries"} tone={margin < 0 ? "destructive" : undefined} />
        <Kpi label="Tonnes delivered" value={formatNumber(sum(done, (d) => d.total_weight_kg) / 1000, 0)} note={`${formatNumber(sum(deliveries, (d) => d.total_weight_kg) / 1000, 0)} t booked in this period`} />
        <Kpi label="On time" value={pct(onTime, dated.length)} note={dated.length ? `${formatNumber(onTime)} of ${plural(dated.length, "delivery", "deliveries")} with a due date` : "No finished deliveries with a due date"} tone={dated.length && onTime < dated.length ? "warning" : undefined} />
      </KpiStrip>

      <StageStrip
        title="Delivery pipeline"
        total={deliveries.length}
        stages={[
          { label: "Pending", statuses: ["pending"] as DeliveryStatus[] },
          { label: "On the road", statuses: MOVING },
          { label: "Delivered", statuses: ["delivered"] as DeliveryStatus[] },
        ].map((st) => {
          const rows = deliveries.filter((d) => st.statuses.includes(d.status));
          return { label: st.label, count: rows.length, note: `${npr(sum(rows, quoted))}, ${formatNumber(sum(rows, (d) => d.total_weight_kg) / 1000, 0)} t` };
        })}
        tail={(() => {
          const late = deliveries.filter((d) => d.status === "delayed");
          return { label: "Delayed", count: late.length, note: late.length ? `${formatNumber(sum(late, (d) => d.total_weight_kg) / 1000, 0)} t held up` : "None" };
        })()}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <TrendCard noun="Deliveries" items={deliveries} at={deliveryAt} metrics={DELIVERY_METRICS} range={range} className="lg:col-span-2" />
        <OutcomeCard
          title="Inquiries"
          rate={decided.length ? pct(won, decided.length) : formatNumber(inquiries.length)}
          rateNote={decided.length ? `won of ${plural(decided.length, "decided inquiry", "decided inquiries")}` : "received, none decided yet"}
          parts={(Object.keys(INQUIRY_STATUS_LABEL) as Inquiry["status"][]).map((s) => ({
            label: INQUIRY_STATUS_LABEL[s],
            count: inquiries.filter((i) => i.status === s).length,
            dot: INQUIRY_DOT[s],
          }))}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Revenue by client">{deliveries.length ? <RankedBars items={tally(deliveries, (d) => d.customer_name, quoted)} format="npr" /> : none("deliveries")}</ChartCard>
        <ChartCard title="Truck km by class">
          {legs.length ? <RankedBars items={tally(legs, (l) => `${CATEGORY_SHORT_LABEL[l.category_code] ?? l.category_code} truck`, (l) => Math.round(l.distance_km * l.trips_required))} format="km" /> : none("truck legs")}
        </ChartCard>
        <ChartCard title="Busiest transfer yards">
          {legs.some((l) => l.transfer_point_name) ? (
            <RankedBars items={tally(legs.filter((l) => l.is_transfer_end && l.transfer_point_name), (l) => l.transfer_point_name!).slice(0, 6)} format="number" />
          ) : (
            none("truck changes")
          )}
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
        <NeedsAttention rows={attention} due={due} className="lg:col-span-2" />
        <OutcomeCard
          title="Road network today"
          rate={pct(roadKm("good"), sum(CONDITIONS, roadKm))}
          rateNote={`of ${formatNumber(sum(CONDITIONS, roadKm), 0)} km in good condition`}
          parts={CONDITIONS.map((c) => ({ label: `${CONDITION_LABEL[c]}, km`, count: Math.round(roadKm(c)), dot: CONDITION_DOT[c] }))}
        />
      </div>
    </>
  );
}

function NeedsAttention({ rows, due, className }: { rows: HaulDelivery[]; due: (d: HaulDelivery) => string | null; className?: string }) {
  return (
    <section className={cn("overflow-hidden rounded-xl border border-border bg-card shadow-xs", className)}>
      <header className="flex items-baseline gap-2 border-b border-border px-5 py-3.5">
        <h3 className="text-sm font-semibold">Needs attention</h3>
        <span className="text-sm text-muted-foreground tabular-nums">{rows.length}</span>
      </header>
      {rows.length ? (
        <ul className="divide-y divide-border">
          {rows.slice(0, 6).map((d) => (
            <li key={d.id}>
              <Link href={`/admin/dispatcher/shipments?d=${d.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                <span className="w-28 shrink-0 font-mono font-medium">{d.delivery_number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{d.customer_name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{d.project_name}</span>
                </span>
                <span className={d.status === "delayed" ? "font-medium text-destructive" : "text-muted-foreground"}>{DELIVERY_STATUS_LABEL[d.status]}</span>
                <span className="w-28 text-right text-xs text-muted-foreground">{due(d) ? `Due ${formatDate(due(d)!)}` : "No due date"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<CircleCheck />} title="Nothing late or delayed" className="m-4" />
      )}
    </section>
  );
}

