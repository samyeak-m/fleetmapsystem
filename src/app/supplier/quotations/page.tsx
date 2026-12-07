"use client";
import * as React from "react";
import Link from "next/link";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { QuotationStateBadge } from "@/components/common/status-badge";
import { useQuotations } from "@/lib/api/hooks";
import { formatDate, formatNPR, formatNumber, unitLabel } from "@/lib/formatting";
import { currentVersion, quotationState, type QuotationState } from "@/lib/quotations";

type Filter = "all" | QuotationState;

export default function SupplierQuotationsPage() {
  const href = useWorkspaceHref();
  const { data, isLoading } = useQuotations();
  const [filter, setFilter] = React.useState<Filter>("all");
  const rows = (data ?? [])
    .map((q) => ({ q, v: currentVersion(q), state: quotationState(q) }))
    .sort((a, b) => b.v.createdAt.localeCompare(a.v.createdAt));
  const count = (s: QuotationState) => rows.filter((r) => r.state === s).length;
  const shown = filter === "all" ? rows : rows.filter((r) => r.state === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quotations"
        description="Prices you've sent. A new version never overwrites the old one."
        action={<Button variant="outline" asChild><Link href={href("/supplier/enquiries")}>Answer enquiries</Link></Button>}
      />

      {isLoading ? (
        <Skeleton className="h-20 rounded-xl" />
      ) : (
        <CountTabs
          label="Filter quotations"
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: "all", label: "All", count: rows.length },
            { key: "awaiting_buyer", label: "Awaiting buyer", count: count("awaiting_buyer") },
            { key: "accepted", label: "Accepted", count: count("accepted") },
            { key: "expired", label: "Expired", count: count("expired") },
            { key: "rejected", label: "Rejected", count: count("rejected") },
          ]}
        />
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : shown.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quotation</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Deliver to</TableHead>
                  <TableHead>Sent</TableHead>
                  <TableHead>Valid until</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map(({ q, v, state }) => (
                  <TableRow key={q.id}>
                    <TableCell>
                      <span className="block font-mono text-xs">{q.code}</span>
                      <span className="block text-xs text-muted-foreground">Version {q.currentVersion}</span>
                    </TableCell>
                    <TableCell>
                      <span className="block font-medium">{q.productName}</span>
                      <span className="block text-xs text-muted-foreground tabular-nums">{formatNumber(q.quantity)} {unitLabel(q.unit)}</span>
                    </TableCell>
                    <TableCell>{q.destinationDistrict}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(v.createdAt)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(v.validUntil)}</TableCell>
                    <TableCell><QuotationStateBadge state={state} /></TableCell>
                    <TableCell className="text-right font-mono font-medium">{formatNPR(v.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState icon={<FileText />} title="Nothing here" description="No quotations match this filter." className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
