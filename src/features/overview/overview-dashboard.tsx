"use client";
import * as React from "react";
import type { Role } from "@/types";
import { useOverview } from "@/lib/api/hooks";
import { StatCard } from "@/components/common/misc";
import { RankedBars, SegmentBar, TimeChart, formatValue } from "@/components/charts";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ChartCard({
  title,
  caption,
  className,
  children,
}: {
  title: string;
  caption: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-col rounded-xl border border-border bg-card p-5 shadow-xs", className)}>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">{caption}</p>
      <div className="mt-5 min-h-0 flex-1">{children}</div>
    </section>
  );
}

export function OverviewDashboard({
  role,
  icons,
  compact = false,
}: {
  role: Role;
  icons?: Record<string, React.ReactNode>;
  compact?: boolean;
}) {
  const { data, isLoading, isFetching } = useOverview(role);

  if (isLoading || !data) {
    return (
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: compact ? 3 : 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const { stats, trend, ranking, mix } = data;
  const side = ranking || mix;

  return (
    <div className={cn("grid gap-4 transition-opacity", isFetching && "opacity-70")}>
      {compact ? (
        <dl className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card shadow-xs">
          {stats.map((s) => (
            <div key={s.key} className="px-3 py-3.5 text-center">
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="mt-1 text-xl font-semibold">{formatValue(s.value, s.format)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s) => (
            <StatCard
              key={s.key}
              label={s.label}
              value={formatValue(s.value, s.format, s.format === "npr")}
              icon={icons?.[s.key]}
              delta={s.delta}
              sub={s.note}
              trend={s.trend}
            />
          ))}
        </div>
      )}

      <div className={cn("grid gap-4", side && "lg:grid-cols-3")}>
        <ChartCard title={trend.title} caption={trend.caption} className={cn(side && "lg:col-span-2", ranking && mix && "lg:row-span-2")}>
          <TimeChart
            points={trend.points}
            format={trend.format}
            kind={trend.kind}
            label={trend.title}
            minHeight={compact ? 200 : 280}
          />
        </ChartCard>
        {ranking ? (
          <ChartCard title={ranking.title} caption={ranking.caption}>
            <RankedBars items={ranking.items} format={ranking.format} />
          </ChartCard>
        ) : null}
        {mix ? (
          <ChartCard title={mix.title} caption={mix.caption}>
            <SegmentBar parts={mix.parts} label={mix.title} />
          </ChartCard>
        ) : null}
      </div>
    </div>
  );
}
