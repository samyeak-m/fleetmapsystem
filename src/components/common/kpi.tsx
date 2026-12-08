import { cn } from "@/lib/utils";

export function KpiStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <dl className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-xs xl:grid-cols-4", className)}>{children}</dl>;
}

export function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "warning" | "destructive" | "success" }) {
  return (
    <div className="min-w-0 bg-card px-5 py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-1 font-display text-3xl font-bold tabular-nums",
          tone === "warning" && "text-warning",
          tone === "destructive" && "text-destructive",
          tone === "success" && "text-success",
        )}
      >
        {value}
      </dd>
      <dd className="mt-0.5 text-xs text-muted-foreground">{note}</dd>
    </div>
  );
}
