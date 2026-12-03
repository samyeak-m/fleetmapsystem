"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CostBreakdown } from "@/components/logistics/cost-breakdown";
import { EmptyState } from "@/components/common/misc";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { useQuotations } from "@/lib/api/hooks";
import { currentVersion, quotationState } from "@/lib/quotations";
import { QuotationStateBadge } from "@/components/common/status-badge";
import { formatDate, formatDistanceKm, formatDuration, formatNPR, unitLabel } from "@/lib/formatting";

export default function BuyerQuotationsPage() {
  const { data, isLoading } = useQuotations();

  if (isLoading) return <><PageHeader title="Quotations" /><Skeleton className="h-64 rounded-lg" /></>;

  return (
    <div>
      <PageHeader title="Quotations" description="Each revision keeps its own figures — older versions are never overwritten." />
      {data && data.length ? (
        <div className="grid gap-4">
          {data.map((q) => {
            const current = currentVersion(q);
            const state = quotationState(q);
            return (
              <Card key={q.id}>
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 border-b">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {q.productName}
                      <span className="font-mono text-xs font-normal text-muted-foreground">{q.code}</span>
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {q.quantity} {unitLabel(q.unit)} → {q.destinationDistrict}
                      {q.distanceKm != null ? <> · {formatDistanceKm(q.distanceKm)} · {formatDuration(q.durationMin)}</> : null}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-lg font-semibold">{formatNPR(current.total)}</p>
                    <div className="mt-1 flex flex-wrap items-center justify-end gap-2">
                      <QuotationStateBadge state={state} />
                      <Badge variant="info">v{q.currentVersion} · valid to {formatDate(current.validUntil)}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-5 pt-5 md:grid-cols-[1fr_auto]">
                  <CostBreakdown components={q.components} total={current.total} totalLabel={q.distanceKm == null ? "Quotation total" : "Total delivery estimate"} />
                  <div className="flex flex-col gap-3 md:w-56">
                    {q.warnings.length ? (
                      <ul className="rounded-md border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
                        {q.warnings.map((w) => <li key={w}>• {w}</li>)}
                      </ul>
                    ) : null}
                    <div className="rounded-md border border-border p-3 text-xs text-muted-foreground">
                      <p className="mb-1.5 font-medium text-foreground">Version history</p>
                      {q.versions.map((v) => (
                        <div key={v.version} className="flex items-center justify-between py-0.5">
                          <span>v{v.version} · {formatDate(v.createdAt)}</span>
                          <span className="font-mono">{formatNPR(v.total)}</span>
                        </div>
                      ))}
                    </div>
                    {state === "awaiting_buyer" ? (
                      <div className="flex gap-2">
                        <Button className="flex-1" onClick={() => toast.success("Quotation accepted (demo)")}>Accept</Button>
                        <Button variant="outline" className="flex-1" onClick={() => toast("Quotation rejected (demo)")}>Reject</Button>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<FileText />} title="No quotations yet" />
      )}
    </div>
  );
}
