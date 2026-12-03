import * as React from "react";
import { cn } from "@/lib/utils";
import { freshnessLabel } from "@/lib/formatting";
import { Clock, HelpCircle } from "lucide-react";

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
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border border-border bg-card p-5 shadow-xs", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular">{value}</p>
          {sub ? <p className="mt-1 text-xs text-muted-foreground">{sub}</p> : null}
        </div>
        {icon ? (
          <span className="flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-5">
            {icon}
          </span>
        ) : null}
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
      <p className="font-display text-base font-semibold">{title}</p>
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
