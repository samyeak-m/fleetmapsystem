"use client";
import * as React from "react";
import { ChevronDown, Package, Repeat } from "lucide-react";
import type { DeliveryEstimate } from "@/types";
import { cn } from "@/lib/utils";
import { VerdictBadge } from "@/components/common/status-badge";
import { SuitabilityTable } from "./suitability-table";
import { CostBreakdown } from "./cost-breakdown";
import { Button } from "@/components/ui/button";
import { formatDistanceKm, formatDuration, formatNPR, formatNumber } from "@/lib/formatting";

export function VehicleEstimateCard({
  estimate,
  onRequestQuotation,
  defaultOpen = false,
}: {
  estimate: DeliveryEstimate;
  onRequestQuotation?: (e: DeliveryEstimate) => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const blocked = estimate.suitability.verdict === "not_feasible";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card shadow-xs transition-colors",
        blocked ? "border-destructive/30" : "border-border",
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-muted/30"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-semibold">{estimate.vehicleLabel}</span>
            <VerdictBadge verdict={estimate.suitability.verdict} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
            <span>{formatDistanceKm(estimate.distanceKm)}</span>
            <span>{formatDuration(estimate.durationMin)}</span>
            {estimate.trips > 1 ? (
              <span className="inline-flex items-center gap-1 text-warning">
                <Repeat className="size-3" /> {estimate.trips} trips
              </span>
            ) : null}
            {estimate.remainingCapacityKg != null ? (
              <span className={cn("inline-flex items-center gap-1", estimate.remainingCapacityKg < 0 && "text-destructive")}>
                <Package className="size-3" />
                {estimate.remainingCapacityKg < 0
                  ? `${formatNumber(-estimate.remainingCapacityKg)} kg over payload`
                  : `${formatNumber(estimate.remainingCapacityKg)} kg spare`}
              </span>
            ) : null}
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-base font-semibold">{formatNPR(estimate.total)}</div>
          <div className="text-[11px] text-muted-foreground">estimate</div>
        </div>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="grid gap-5 border-t border-border bg-muted/20 p-5">
          <SuitabilityTable result={estimate.suitability} />
          <CostBreakdown
            components={estimate.components}
            total={estimate.total}
            snapshot={estimate.snapshot}
            action={
              onRequestQuotation ? (
                <Button className="h-10 px-5" disabled={blocked} onClick={() => onRequestQuotation(estimate)}>
                  {blocked ? "Not available for this route" : "Request quotation"}
                </Button>
              ) : null
            }
          />
        </div>
      ) : null}
    </div>
  );
}
