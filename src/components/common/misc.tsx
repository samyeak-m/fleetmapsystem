import * as React from "react";
import { cn } from "@/lib/utils";
import { freshnessLabel } from "@/lib/formatting";
import { ArrowDownRight, ArrowUpRight, Clock, HelpCircle } from "lucide-react";
import { Sparkline } from "@/components/charts";

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-block text-sm font-semibold text-primary", className)}>{children}</span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  delta,
  trend,
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  delta?: { pct: number; period: string; upIsGood?: boolean };
  trend?: number[];
  className?: string;
}) {
  const tone =
    !delta || delta.upIsGood == null
      ? "bg-muted text-foreground"
      : (delta.pct >= 0) === delta.upIsGood
        ? "bg-success/12 text-success"
        : "bg-destructive/10 text-destructive";
  const Arrow = delta && delta.pct < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <div className={cn("flex flex-col rounded-xl border border-border bg-card p-5 shadow-xs", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        {icon ? (
          <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-3 whitespace-nowrap text-[1.75rem] font-semibold leading-none tracking-tight">{value}</p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        {delta ? (
          <p className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
            <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold", tone)}>
              <Arrow className="size-3.5" />
              {Math.abs(delta.pct)}%
            </span>
            vs {delta.period}
          </p>
        ) : sub ? (
          <p className="text-xs text-muted-foreground">{sub}</p>
        ) : null}
        {trend && trend.length > 1 ? <Sparkline values={trend} /> : null}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card/60 px-6 py-14 text-center",
        className,
      )}
    >
      {icon ? (
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-6">
          {icon}
        </span>
      ) : null}
      <p className="text-base font-semibold">{title}</p>
      {description ? (
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action}
    </div>
  );
}

export function Freshness({ iso, className }: { iso: string | null | undefined; className?: string }) {
  const f = freshnessLabel(iso);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs",
        f.stale ? "text-warning" : "text-muted-foreground",
        className,
      )}
    >
      <Clock className="size-3" />
      {f.text}
    </span>
  );
}

/** Explicit "value not known" marker — per spec, unknown is never shown as a safe/pass value. */
export function Unknown({ label = "Unknown" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <HelpCircle className="size-3.5" />
      {label}
    </span>
  );
}

export interface CountTab<K extends string> {
  key: K;
  label: string;
  count: number;
}

/** Count strip that doubles as a filter. */
export function CountTabs<K extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: CountTab<K>[];
  value: K;
  onChange: (key: K) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-border bg-card p-1 shadow-xs">
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <button
            key={t.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(t.key)}
            className={cn(
              "inline-flex h-8 items-center gap-2 rounded-md px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              on ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {t.label}
            <span className={cn("min-w-5 rounded-full px-1.5 text-center text-xs font-medium tabular-nums", on ? "bg-primary text-primary-foreground" : t.count ? "bg-muted text-foreground" : "bg-muted/60 text-muted-foreground")}>
              {t.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
