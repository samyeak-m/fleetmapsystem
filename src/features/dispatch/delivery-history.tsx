"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Users } from "lucide-react";
import type { Order, OrderStatus } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { Kpi, KpiStrip } from "@/components/common/kpi";
import { OrderStatusBadge } from "@/components/common/status-badge";
import { DateRangeFilter, presetRange } from "@/features/reports/date-range";
import { useOrders } from "@/lib/api/hooks";
import { addDays, inRange, localDay, parseDay, type DayRange } from "@/lib/reports/range";
import { formatNPR, formatNumber, unitLabel } from "@/lib/formatting";
import { cn } from "@/lib/utils";

const DONE: OrderStatus[] = ["delivered", "failed_delivery", "cancelled"];
const NO_RIDER = "No driver recorded";

type Finished = Order & { finishedAt: string };

const riderOf = (o: Order) => o.driverName ?? NO_RIDER;
const valueOf = (os: Order[]) => os.reduce((a, o) => a + (o.status === "delivered" ? (o.total ?? 0) : 0), 0);
const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;
const initials = (name: string) =>
  name === NO_RIDER ? "?" : name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function groupBy<T>(items: T[], key: (t: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const it of items) m.set(key(it), [...(m.get(key(it)) ?? []), it]);
  return [...m];
}

function counts(os: Order[]) {
  const delivered = os.filter((o) => o.status === "delivered").length;
  const failed = os.filter((o) => o.status === "failed_delivery").length;
  return { delivered, failed, cancelled: os.length - delivered - failed };
}

export function DeliveryHistory() {
  const { data: orders, isLoading } = useOrders();
  const [today] = React.useState(() => localDay(Date.now()));
  const [range, setRange] = React.useState<DayRange>(() => presetRange("30", today, today));
  const [rider, setRider] = React.useState<string | null>(null);

  const done = (orders ?? []).filter((o): o is Finished => DONE.includes(o.status) && !!o.finishedAt);
  const earliest = [today, ...done.map((o) => localDay(o.finishedAt))].sort()[0];
  const inPeriod = done.filter((o) => inRange(o.finishedAt, range)).sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
  const shown = rider ? inPeriod.filter((o) => riderOf(o) === rider) : inPeriod;
  const riders = groupBy(inPeriod, riderOf)
    .map(([name, os]) => ({ name, orders: os, ...counts(os), value: valueOf(os), vehicles: [...new Set(os.map((o) => o.assignedVehicle?.registration).filter(Boolean))] as string[] }))
    .sort((a, b) => b.delivered - a.delivered || b.value - a.value);
  const days = groupBy(shown, (o) => localDay(o.finishedAt));
  const c = counts(shown);
  const decided = c.delivered + c.failed;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Delivery history"
        badge={orders ? <span className="text-sm text-muted-foreground">{plural(shown.length, "delivery", "deliveries")}</span> : undefined}
        action={<DateRangeFilter value={range} onChange={setRange} earliest={earliest} today={today} />}
      />

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      ) : (
        <>
          <KpiStrip>
            <Kpi label="Delivered" value={formatNumber(c.delivered)} note={formatNPR(valueOf(shown))} />
            <Kpi label="Failed" value={formatNumber(c.failed)} note={c.cancelled ? `${plural(c.cancelled, "cancelled delivery", "cancelled deliveries")} not counted` : "Not delivered to site"} tone={c.failed ? "destructive" : undefined} />
            <Kpi label="Success rate" value={decided ? `${Math.round((c.delivered / decided) * 100)}%` : "No data"} note={`${formatNumber(c.delivered)} of ${plural(decided, "attempt")}`} />
            <Kpi label={rider ? "Rider" : "Riders"} value={rider ? initials(rider) : formatNumber(riders.length)} note={rider ?? "With a delivery in this period"} />
          </KpiStrip>

          {inPeriod.length ? (
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              <RiderPanel riders={riders} active={rider} onPick={setRider} total={inPeriod.length} />
              <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
                {days.map(([day, os]) => (
                  <DayCard key={day} day={day} today={today} orders={os} />
                ))}
              </div>
            </div>
          ) : (
            <EmptyState icon={<History />} title="No finished deliveries" description="Nothing was delivered or marked failed in this period. Try a longer range." />
          )}
        </>
      )}
    </div>
  );
}

function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-graphite text-xs font-semibold text-white", className)}>
      {initials(name)}
    </span>
  );
}

function Outcome({ delivered, failed, cancelled }: { delivered: number; failed: number; cancelled: number }) {
  const parts = [
    { n: delivered, cls: "bg-success", label: "delivered" },
    { n: failed, cls: "bg-destructive", label: "failed" },
    { n: cancelled, cls: "bg-muted-foreground/40", label: "cancelled" },
  ].filter((p) => p.n);
  return (
    <span className="flex h-1.5 gap-0.5" role="img" aria-label={parts.map((p) => `${p.n} ${p.label}`).join(", ")}>
      {parts.map((p) => (
        <span key={p.label} className={cn("rounded-[2px]", p.cls)} style={{ flexGrow: p.n, flexBasis: 0 }} />
      ))}
    </span>
  );
}

function RiderPanel({
  riders,
  active,
  onPick,
  total,
}: {
  riders: { name: string; delivered: number; failed: number; cancelled: number; value: number; vehicles: string[] }[];
  active: string | null;
  onPick: (r: string | null) => void;
  total: number;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs lg:sticky lg:top-20">
      <header className="flex items-baseline gap-2 border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold">Riders</h3>
        <span className="text-sm text-muted-foreground tabular-nums">{riders.length}</span>
      </header>
      <ul className="divide-y divide-border">
        <li>
          <button
            type="button"
            aria-pressed={!active}
            onClick={() => onPick(null)}
            className={cn("flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", !active ? "bg-primary/5" : "hover:bg-muted/50")}
          >
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-4" />
            </span>
            <span className={cn("flex-1 font-medium", !active && "text-primary")}>All riders</span>
            <span className="text-xs text-muted-foreground tabular-nums">{plural(total, "delivery", "deliveries")}</span>
          </button>
        </li>
        {riders.map((r) => {
          const on = active === r.name;
          return (
            <li key={r.name}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(on ? null : r.name)}
                className={cn("grid w-full grid-cols-[minmax(0,1fr)] gap-2 px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", on ? "bg-primary/5" : "hover:bg-muted/50")}
              >
                <span className="flex items-center gap-3">
                  <Avatar name={r.name} className={on ? "bg-primary" : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate font-medium", on && "text-primary")}>{r.name}</span>
                    <span className="block truncate font-mono text-[11px] text-muted-foreground">{r.vehicles.join(", ") || "No vehicle"}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-mono text-xs font-medium">{formatNPR(r.value)}</span>
                    <span className="block text-[11px] text-muted-foreground">
                      {outcomeText(r)}
                    </span>
                  </span>
                </span>
                <Outcome delivered={r.delivered} failed={r.failed} cancelled={r.cancelled} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function outcomeText(c: { delivered: number; failed: number; cancelled: number }) {
  return [
    c.delivered && `${formatNumber(c.delivered)} delivered`,
    c.failed && `${formatNumber(c.failed)} failed`,
    c.cancelled && `${formatNumber(c.cancelled)} cancelled`,
  ].filter(Boolean).join(", ");
}

function dayTitle(day: string, today: string) {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  return parseDay(day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
}

function DayCard({ day, today, orders }: { day: string; today: string; orders: Finished[] }) {
  const path = usePathname();
  const byRider = groupBy(orders, riderOf);
  const c = counts(orders);
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border bg-muted/40 px-5 py-3">
        <h3 className="text-sm font-semibold">
          {dayTitle(day, today)}
          {day === today || day === addDays(today, -1) ? (
            <span className="ml-2 font-normal text-muted-foreground">{parseDay(day).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
          ) : null}
        </h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          {outcomeText(c)}, <span className="font-mono font-medium text-foreground">{formatNPR(valueOf(orders))}</span>
        </span>
      </header>
      <div className="divide-y divide-border">
        {byRider.map(([name, os]) => (
          <div key={name} className="grid gap-3 px-5 py-4 md:grid-cols-[13rem_minmax(0,1fr)]">
            <div className="flex items-center gap-3 md:items-start">
              <Avatar name={name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{name}</p>
                <p className="text-xs text-muted-foreground">
                  {plural(os.length, "drop")}, <span className="font-mono">{formatNPR(valueOf(os))}</span>
                </p>
              </div>
            </div>
            <ol className="relative space-y-2 md:border-l md:border-border md:pl-5">
              {os.map((o) => (
                <li key={o.id}>
                  <Link href={`${path}/${encodeURIComponent(o.code)}`} className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-lg border border-border px-3 py-2.5 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">{time(o.finishedAt)}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{o.productName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      <span className="font-mono">{o.code}</span>, {formatNumber(o.quantity)} {unitLabel(o.unit)} to {o.destinationDistrict}
                      {o.assignedVehicle ? `, ${o.assignedVehicle.registration}` : ""}
                    </span>
                  </span>
                  <span className="col-start-2 flex items-center justify-between gap-2 sm:col-start-auto sm:flex-col sm:items-end sm:gap-1">
                    <OrderStatusBadge status={o.status} />
                    <span className={cn("font-mono text-xs", o.status === "delivered" ? "font-medium" : "text-muted-foreground line-through")}>{o.total == null ? "Unpriced" : formatNPR(o.total)}</span>
                  </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
