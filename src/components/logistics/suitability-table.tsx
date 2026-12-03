import { CheckCircle2, CircleHelp, TriangleAlert, XCircle } from "lucide-react";
import type { CheckStatus, SuitabilityResult } from "@/types";
import { cn } from "@/lib/utils";
import { VerdictBadge } from "@/components/common/status-badge";
import { formatDateTime } from "@/lib/formatting";

const ICON: Record<CheckStatus, { icon: typeof CheckCircle2; className: string; word: string }> = {
  passed: { icon: CheckCircle2, className: "text-success", word: "Passed" },
  warning: { icon: TriangleAlert, className: "text-warning", word: "Warning" },
  unknown: { icon: CircleHelp, className: "text-muted-foreground", word: "Unknown" },
  failed: { icon: XCircle, className: "text-destructive", word: "Failed" },
};

export function SuitabilityTable({ result }: { result: SuitabilityResult }) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Vehicle suitability
        </span>
        <VerdictBadge verdict={result.verdict} />
      </div>
      <ul className="divide-y divide-border rounded-md border border-border">
        {result.checks.map((c) => {
          const meta = ICON[c.status];
          const Icon = meta.icon;
          return (
            <li key={c.key} className="flex items-start gap-3 px-3 py-2.5">
              <Icon className={cn("mt-0.5 size-4 shrink-0", meta.className)} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{c.label}</span>
                  <span className={cn("text-xs font-semibold", meta.className)}>{meta.word}</span>
                </div>
                <p className="text-xs text-muted-foreground">{c.explanation}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Unknown values are not treated as safe. Rules {result.rulesVersion} · evaluated{" "}
        {formatDateTime(result.evaluatedAt)}.
      </p>
    </div>
  );
}
