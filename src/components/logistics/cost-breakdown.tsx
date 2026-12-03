import type { CostComponent } from "@/types";
import { formatNPR } from "@/lib/formatting";

export function CostBreakdown({
  components,
  total,
  snapshot,
}: {
  components: CostComponent[];
  total: number;
  snapshot?: {
    formulaVersion: string;
    fuelRateVersion: string;
    calculatedAt: string;
  };
}) {
  return (
    <div>
      <span className="mb-3 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Cost breakdown
      </span>
      <ul className="divide-y divide-border rounded-md border border-border">
        {components.map((c) => (
          <li key={c.key} className="flex items-center justify-between gap-3 px-3 py-2">
            <div className="min-w-0">
              <span className="text-sm">{c.label}</span>
              {c.note ? <p className="text-[11px] text-muted-foreground">{c.note}</p> : null}
            </div>
            <span className="font-mono text-sm tabular">{formatNPR(c.amount)}</span>
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 bg-muted/50 px-3 py-2.5">
          <span className="text-sm font-semibold">Total delivery estimate</span>
          <span className="font-mono text-base font-semibold">{formatNPR(total)}</span>
        </li>
      </ul>
      {snapshot ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Estimate — not a confirmed price. Formula {snapshot.formulaVersion} · fuel rate{" "}
          {snapshot.fuelRateVersion}. Historical quotations keep their original figures.
        </p>
      ) : null}
    </div>
  );
}
