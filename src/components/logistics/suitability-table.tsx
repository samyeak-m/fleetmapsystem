import { CheckCircle2, CircleHelp, TriangleAlert, XCircle } from "lucide-react";
import type { CheckStatus, SuitabilityResult } from "@/types";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/formatting";

export const CHECK_ICON: Record<CheckStatus, { icon: typeof CheckCircle2; className: string; word: string }> = {
  passed: { icon: CheckCircle2, className: "text-success", word: "Passed" },
  warning: { icon: TriangleAlert, className: "text-warning", word: "Warning" },
  unknown: { icon: CircleHelp, className: "text-muted-foreground", word: "Unknown" },
  failed: { icon: XCircle, className: "text-destructive", word: "Failed" },
};

export function SuitabilityTable({ result }: { result: SuitabilityResult }) {
  return (
    <section className="@container">
      <h3 className="mb-2.5 text-sm font-semibold">Vehicle suitability</h3>
      <ul className="grid gap-2 @lg:grid-cols-2 @3xl:grid-cols-3">
        {result.checks.map((c) => {
          const meta = CHECK_ICON[c.status];
          const Icon = meta.icon;
          return (
            <li key={c.key} className="flex gap-2.5 rounded-lg bg-card p-3 ring-1 ring-border">
              <Icon className={cn("mt-0.5 size-4 shrink-0", meta.className)} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">{c.label}</span>
                  <span className={cn("shrink-0 text-xs font-semibold", meta.className)}>{meta.word}</span>
                </div>
                <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{c.explanation}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Unknown values are not treated as safe. Rules {result.rulesVersion}, evaluated {formatDateTime(result.evaluatedAt)}.
      </p>
    </section>
  );
}
