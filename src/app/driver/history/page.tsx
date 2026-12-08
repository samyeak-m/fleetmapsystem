"use client";
import * as React from "react";
import Link from "next/link";
import { Ban, ChevronRight, CircleCheck, CircleX, History, MapPin } from "lucide-react";
import type { Order } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { useOrders } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth/context";
import { formatDate, formatNumber, unitLabel } from "@/lib/formatting";
import { localDay, addDays } from "@/lib/reports/range";
import { cn } from "@/lib/utils";

type Filter = "all" | "delivered" | "missed";

const DONE = ["delivered", "failed_delivery", "cancelled"];
const STATUS = {
  delivered: { label: "Delivered", icon: CircleCheck, tone: "bg-success/10 text-success" },
  failed_delivery: { label: "Failed", icon: CircleX, tone: "bg-destructive/10 text-destructive" },
  cancelled: { label: "Cancelled", icon: Ban, tone: "bg-muted text-muted-foreground" },
} as const;

const finished = (o: Order) => o.finishedAt ?? o.createdAt;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export default function DriverHistoryPage() {
  const { user } = useAuth();
  const { data, isLoading } = useOrders();
  const [filter, setFilter] = React.useState<Filter>("all");
  const [today] = React.useState(() => localDay(Date.now()));

  const done = React.useMemo(
    () => (data ?? []).filter((o) => o.driverName === user?.name && DONE.includes(o.status)).sort((a, b) => finished(b).localeCompare(finished(a))),
    [data, user?.name],
  );
  const delivered = done.filter((o) => o.status === "delivered").length;
  const missed = done.length - delivered;
  const weekAgo = addDays(today, -6);
  const thisWeek = done.filter((o) => localDay(finished(o)) >= weekAgo).length;
  const shown = done.filter((o) => filter === "all" || (filter === "delivered") === (o.status === "delivered"));

  const groups = React.useMemo(() => {
    const m = new Map<string, Order[]>();
    for (const o of shown) {
      const d = localDay(finished(o));
      m.set(d, [...(m.get(d) ?? []), o]);
    }
    return [...m];
  }, [shown]);
  const dayLabel = (d: string) => (d === today ? "Today" : d === addDays(today, -1) ? "Yesterday" : formatDate(d));

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-2">
        <h1 className="font-display text-xl font-bold">Delivery history</h1>
        {data ? <span className="text-sm tabular-nums text-muted-foreground">{formatNumber(done.length)}</span> : null}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-xl" />
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            {[
              { label: "Delivered", value: delivered, tone: "text-success" },
              { label: "Not delivered", value: missed, tone: missed ? "text-destructive" : "" },
              { label: "Last 7 days", value: thisWeek, tone: "" },
            ].map((s) => (
              <div key={s.label} className="px-3 py-3 text-center">
                <dd className={cn("font-display text-2xl font-bold tabular-nums", s.tone)}>{formatNumber(s.value)}</dd>
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
              </div>
            ))}
          </dl>

          <div role="group" aria-label="Show" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {(
              [
                ["all", "All", done.length],
                ["delivered", "Delivered", delivered],
                ["missed", "Not delivered", missed],
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={cn(
                  "h-9 rounded-md text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  filter === key ? "bg-card font-medium text-foreground shadow-xs" : "text-muted-foreground",
                )}
              >
                {label} <span className="tabular-nums opacity-70">{count}</span>
              </button>
            ))}
          </div>

          {groups.length ? (
            groups.map(([d, rows]) => (
              <section key={d} aria-labelledby={`day-${d}`}>
                <h2 id={`day-${d}`} className="mb-2 px-1 text-xs font-medium text-muted-foreground">
                  {dayLabel(d)}
                </h2>
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                  {rows.map((o) => {
                    const s = STATUS[o.status as keyof typeof STATUS];
                    return (
                      <li key={o.id}>
                        <Link
                          href={`/driver/history/${encodeURIComponent(o.code)}`}
                          className="flex min-h-16 items-center gap-3 px-3.5 py-3 transition-colors active:bg-muted hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                        >
                          <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", s.tone)}>
                            <s.icon className="size-5" aria-hidden />
                          </span>
                          <span className="sr-only">{s.label}:</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="truncate font-medium">{o.productName}</span>
                              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{time(finished(o))}</span>
                            </span>
                            <span className="block truncate text-sm text-muted-foreground">
                              {formatNumber(o.quantity)} {unitLabel(o.unit)}, {o.supplierName}
                            </span>
                            <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                              <MapPin className="size-3.5 shrink-0" aria-hidden />
                              <span className="truncate">{o.destinationDistrict}</span>
                              <span className="font-mono">{o.code}</span>
                              {o.status !== "delivered" ? <span className={cn("ml-auto rounded px-1.5 py-0.5 font-medium", s.tone)}>{s.label}</span> : null}
                            </span>
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          ) : (
            <EmptyState
              icon={<History />}
              title={done.length ? "Nothing in this filter" : "No finished deliveries yet"}
              description={done.length ? undefined : "Delivered and failed deliveries are kept here."}
            />
          )}
        </>
      )}
    </div>
  );
}
