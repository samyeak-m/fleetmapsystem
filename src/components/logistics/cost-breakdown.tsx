import type { ReactNode } from "react";
import type { CostComponent } from "@/types";
import { formatNPR } from "@/lib/formatting";

export function CostBreakdown({
  components,
  total,
  snapshot,
  action,
  totalLabel = "Total delivery estimate",
}: {
  components: CostComponent[];
  total: number;
  snapshot?: {
    formulaVersion: string;
    fuelRateVersion: string;
    calculatedAt: string;
  };
  action?: ReactNode;
  totalLabel?: string;
}) {
  return (
    <section className="@container">
      <h3 className="mb-1 text-sm font-semibold">Cost breakdown</h3>
      <ul className="grid gap-x-8 @xl:grid-cols-2">
        {components.map((c) => (
          <li key={c.key} className="flex items-center justify-between gap-3 border-b border-border py-2">
            <div className="min-w-0">
              <span className="text-sm">{c.label}</span>
              {c.note ? <p className="text-[11px] text-muted-foreground">{c.note}</p> : null}
            </div>
            <span className="shrink-0 whitespace-nowrap font-mono text-sm tabular">{formatNPR(c.amount)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 px-4 py-3">
        <div>
          <span className="block text-xs text-muted-foreground">{totalLabel}</span>
          <span className="font-mono text-lg font-semibold">{formatNPR(total)}</span>
        </div>
        {action}
      </div>
      {snapshot ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Estimate, not a confirmed price. Formula {snapshot.formulaVersion}, fuel rate {snapshot.fuelRateVersion}.
          Historical quotations keep their original figures.
        </p>
      ) : null}
    </section>
  );
}
