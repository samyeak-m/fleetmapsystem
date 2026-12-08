"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookUser, Mail, MapPin, Phone, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useWorkspaceHref } from "@/components/layout/workspace-href";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/common/misc";
import { Kpi, KpiStrip } from "@/components/common/kpi";
import { TableCard } from "@/components/common/table-card";
import { useClientBook } from "@/lib/api/haul-hooks";
import type { ClientBookRow } from "@/lib/api/haul-types";
import { formatDate, formatNPR, formatNumber } from "@/lib/formatting";

const SITES_SHOWN = 2;
const stop = (e: React.MouseEvent) => e.stopPropagation();
const t = (n: number) => `${formatNumber(n, n % 1 ? 1 : 0)} t`;
const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;

export default function ClientBookPage() {
  const { data, isLoading } = useClientBook();
  const [q, setQ] = React.useState("");
  const rows = data ?? [];
  const term = q.trim().toLowerCase();
  const shown = term
    ? rows.filter((r) =>
        [r.customer.name, r.customer.contact_person, r.customer.phone, r.customer.email, ...r.projects.flatMap((p) => [p.name, p.district])].some((s) =>
          s?.toLowerCase().includes(term),
        ),
      )
    : rows;
  const sum = (f: (r: ClientBookRow) => number) => rows.reduce((a, r) => a + f(r), 0);
  const moving = sum((r) => r.active_delivery_count);
  const inquiries = sum((r) => r.open_inquiry_count);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client book"
        badge={data ? <span className="text-sm text-muted-foreground">{plural(rows.length, "client")}</span> : undefined}
      />

      {isLoading ? (
        <Skeleton className="h-28 rounded-xl" />
      ) : (
        <KpiStrip>
          <Kpi label="Active deliveries" value={formatNumber(moving)} note={`Across ${plural(rows.filter((r) => r.active_delivery_count).length, "client")}`} />
          <Kpi label="Tonnes in transit" value={t(sum((r) => r.tonnes_in_transit))} note={`Of ${t(sum((r) => r.tonnes_ordered))} ordered`} />
          <Kpi label="Billed" value={formatNPR(sum((r) => r.billed_npr))} note={`For ${plural(sum((r) => r.delivery_count), "delivery", "deliveries")}`} />
          <Kpi label="Open inquiries" value={formatNumber(inquiries)} note={inquiries ? "Waiting on a reply or decision" : "All answered"} tone={inquiries ? "warning" : undefined} />
        </KpiStrip>
      )}

      <TableCard
        title="Clients"
        count={data ? shown.length : undefined}
        action={
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-9 pl-9" placeholder="Search clients, contacts or sites" aria-label="Search clients" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        }
      >
        {isLoading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : !shown.length ? (
          <EmptyState icon={<BookUser />} title={term ? "No client matches that search" : "No clients yet"} className="m-4" />
        ) : (
          <Table className="min-w-[56rem] table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[28%]">Client</TableHead>
                <TableHead className="w-[24%]">Sites</TableHead>
                <TableHead className="w-36">Orders</TableHead>
                <TableHead>In transit</TableHead>
                <TableHead className="w-40 text-right">Billed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((r) => (
                <ClientRow key={r.customer.id} r={r} />
              ))}
            </TableBody>
          </Table>
        )}
      </TableCard>
    </div>
  );
}

function ClientRow({ r }: { r: ClientBookRow }) {
  const href = useWorkspaceHref();
  const router = useRouter();
  const c = r.customer;
  const extra = r.projects.length - SITES_SHOWN;
  const share = r.tonnes_ordered ? Math.min(100, (r.tonnes_in_transit / r.tonnes_ordered) * 100) : 0;
  const report = href(`/dispatcher/clients/${encodeURIComponent(c.id)}`);
  return (
    <TableRow onClick={() => router.push(report)} className="cursor-pointer [&>td]:h-auto [&>td]:py-3.5 [&>td]:align-top [&>td]:whitespace-normal">
      <TableCell>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={report} onClick={stop} className="rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            {c.name}
          </Link>
          {r.open_inquiry_count ? (
            <Link
              href={href("/dispatcher/inquiries")} onClick={stop}
              className="rounded bg-warning/15 px-1.5 py-px text-xs font-medium text-warning hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {plural(r.open_inquiry_count, "open inquiry", "open inquiries")}
            </Link>
          ) : null}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{c.contact_person ?? "No contact on file"}</span>
        {c.phone || c.email ? (
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
            {c.phone ? (
              <a href={`tel:${c.phone.replace(/\s+/g, "")}`} onClick={stop} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground hover:underline">
                <Phone className="size-3" />
                {c.phone}
              </a>
            ) : null}
            {c.email ? (
              <a href={`mailto:${c.email}`} onClick={stop} className="inline-flex min-w-0 items-center gap-1 text-muted-foreground hover:text-foreground hover:underline">
                <Mail className="size-3 shrink-0" />
                <span className="truncate">{c.email}</span>
              </a>
            ) : null}
          </span>
        ) : null}
      </TableCell>
      <TableCell>
        {r.projects.length ? (
          <ul className="space-y-1 text-sm">
            {r.projects.slice(0, SITES_SHOWN).map((p) => (
              <li key={p.id} className="flex gap-1.5">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                <span>
                  {p.name}
                  {p.district ? <span className="text-muted-foreground">, {p.district}</span> : null}
                </span>
              </li>
            ))}
            {extra > 0 ? (
              <li className="pl-5 text-xs text-muted-foreground" title={r.projects.slice(SITES_SHOWN).map((p) => p.name).join(", ")}>
                {plural(extra, "more site")}
              </li>
            ) : null}
          </ul>
        ) : (
          <span className="text-sm text-muted-foreground">No sites yet</span>
        )}
      </TableCell>
      <TableCell>
        <span className="block font-medium tabular-nums">{formatNumber(r.order_count)}</span>
        <span className="block text-xs text-muted-foreground">{formatNumber(r.open_order_count)} open</span>
        {r.last_order_at ? <span className="block text-xs text-muted-foreground">Last {formatDate(r.last_order_at)}</span> : null}
      </TableCell>
      <TableCell>
        <span className="block text-sm">
          <span className="font-medium tabular-nums">{t(r.tonnes_in_transit)}</span>
          <span className="text-muted-foreground"> of {t(r.tonnes_ordered)}</span>
        </span>
        <span aria-hidden className="mt-1.5 block h-1.5 max-w-56 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
        </span>
        <span className="mt-1 block text-xs text-muted-foreground">
          {r.active_delivery_count ? `${plural(r.active_delivery_count, "delivery", "deliveries")} moving` : "Nothing moving"}
        </span>
      </TableCell>
      <TableCell className="text-right">
        {r.billed_npr ? (
          <>
            <span className="block font-mono font-medium">{formatNPR(r.billed_npr)}</span>
            <span className="block text-xs text-muted-foreground">{plural(r.delivery_count, "delivery", "deliveries")}</span>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">Nothing billed</span>
        )}
      </TableCell>
    </TableRow>
  );
}
