"use client";
import * as React from "react";
import { BookUser, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, StatCard } from "@/components/common/misc";
import { useClientBook } from "@/lib/api/haul-hooks";
import { formatDate, formatNPR, formatNumber } from "@/lib/formatting";

export default function ClientBookPage() {
  const { data, isLoading } = useClientBook();
  const [q, setQ] = React.useState("");
  const rows = data ?? [];
  const term = q.trim().toLowerCase();
  const shown = term
    ? rows.filter((r) => [r.customer.name, r.customer.contact_person, ...r.projects.map((p) => p.name)].some((s) => s?.toLowerCase().includes(term)))
    : rows;

  return (
    <div className="space-y-6">
      <PageHeader title="Client book" description="Each client with their sites, the work on the books and what is moving now. Counted from orders, deliveries and inquiries." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Clients" value={isLoading ? "…" : formatNumber(rows.length)} />
        <StatCard label="Active deliveries" value={isLoading ? "…" : formatNumber(rows.reduce((t, r) => t + r.active_delivery_count, 0))} />
        <StatCard label="Tonnes in transit" value={isLoading ? "…" : `${formatNumber(rows.reduce((t, r) => t + r.tonnes_in_transit, 0), 1)} t`} />
        <StatCard label="Open inquiries" value={isLoading ? "…" : formatNumber(rows.reduce((t, r) => t + r.open_inquiry_count, 0))} />
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="h-10 pl-9" placeholder="Search clients, contacts or sites" aria-label="Search clients" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>
      ) : !shown.length ? (
        <EmptyState icon={<BookUser />} title="No client matches that search" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((r) => (
            <Card key={r.customer.id}>
              <CardContent className="space-y-4 pt-6">
                <div>
                  <p className="font-semibold">{r.customer.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[r.customer.contact_person, r.customer.phone, r.customer.email].filter(Boolean).join(", ") || "No contact on file"}
                  </p>
                </div>
                <dl className="grid grid-cols-3 gap-3 text-sm">
                  <Fact label="Orders" value={`${r.order_count} (${r.open_order_count} open)`} />
                  <Fact label="Deliveries" value={`${r.delivery_count} (${r.active_delivery_count} moving)`} />
                  <Fact label="Billed" value={formatNPR(r.billed_npr)} />
                  <Fact label="Tonnes ordered" value={`${formatNumber(r.tonnes_ordered, 1)} t`} />
                  <Fact label="In transit" value={`${formatNumber(r.tonnes_in_transit, 1)} t`} />
                  <Fact label="Last order" value={formatDate(r.last_order_at)} />
                </dl>
                <div>
                  <p className="mb-1.5 text-xs text-muted-foreground">Sites</p>
                  <ul className="flex flex-wrap gap-1.5">
                    {r.projects.length ? (
                      r.projects.map((p) => (
                        <li key={p.id} className="rounded-md bg-muted px-2 py-1 text-xs">
                          {p.name}{p.district ? `, ${p.district}` : ""}
                        </li>
                      ))
                    ) : (
                      <li className="text-xs text-muted-foreground">No sites yet</li>
                    )}
                  </ul>
                </div>
                {r.open_inquiry_count ? <p className="text-xs text-warning">{r.open_inquiry_count} inquiry awaiting a reply or decision.</p> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
