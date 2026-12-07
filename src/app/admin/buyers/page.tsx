"use client";
import Link from "next/link";
import { CircleCheck, Package, UserRound, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/common/status-badge";
import { EmptyState, StatCard } from "@/components/common/misc";
import { formatValue } from "@/components/charts";
import { CsvButton, day, downloadCsv } from "@/features/reports/reports";
import { TableCard } from "@/components/common/table-card";
import { buyerReports } from "@/features/buyers/report";
import { useOrders, useQuotations, useUsers } from "@/lib/api/hooks";
import { formatDate, formatNPR } from "@/lib/formatting";

export default function AdminBuyersPage() {
  const users = useUsers().data;
  const orders = useOrders().data;
  const quotations = useQuotations().data;

  if (!users || !orders || !quotations) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Buyers"
          description="Every buyer account with its orders, spend and quotations."
        />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const rows = buyerReports(users, orders, quotations);
  const committed = rows.reduce((a, r) => a + r.committedNpr, 0);
  const download = () =>
    downloadCsv("buyers", rows, [
      ["Buyer", (r) => r.buyer.name],
      ["Email", (r) => r.buyer.email],
      ["Orders", (r) => r.orders.length],
      ["Open", (r) => r.open],
      ["Delivered", (r) => r.delivered],
      ["Failed deliveries", (r) => r.failed],
      ["Committed spend (NPR)", (r) => r.committedNpr],
      ["Awaiting decision (NPR)", (r) => r.awaitingNpr],
      ["Quotations", (r) => r.quotations.length],
      ["Quotations accepted", (r) => r.quotesAccepted],
      ["Last order", (r) => (r.lastOrderAt ? day(r.lastOrderAt) : "")],
      ["Status", (r) => (r.buyer.active ? "Active" : "Suspended")],
    ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buyers"
        description="Every buyer account with its orders, spend and quotations. Open a buyer for their full report."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Buyers"
          value={rows.length}
          sub={`${rows.filter((r) => r.buyer.active).length} active`}
          icon={<UserRound />}
        />
        <StatCard
          label="Committed spend"
          value={formatValue(committed, "npr", true)}
          sub="Confirmed and delivered orders"
          icon={<Wallet />}
        />
        <StatCard
          label="Open orders"
          value={rows.reduce((a, r) => a + r.open, 0)}
          sub="Not yet delivered or closed"
          icon={<Package />}
        />
        <StatCard
          label="Delivered"
          value={rows.reduce((a, r) => a + r.delivered, 0)}
          sub="Completed deliveries"
          icon={<CircleCheck />}
        />
      </div>

      <TableCard
        title="All buyers"
        count={rows.length}
        action={<CsvButton onClick={download} disabled={!rows.length} />}
      >
        {!rows.length ? (
          <EmptyState
            icon={<UserRound />}
            title="No buyers yet"
            description="Buyer accounts appear here once they register or you add one under users."
            className="m-4"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Buyer</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Open</TableHead>
                <TableHead className="text-right">Committed spend</TableHead>
                <TableHead className="text-right">Awaiting decision</TableHead>
                <TableHead className="text-right">Quotations</TableHead>
                <TableHead>Last order</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.buyer.id} className="relative">
                  <TableCell>
                    <Link
                      href={`/admin/buyers/${r.buyer.id}`}
                      className="font-medium after:absolute after:inset-0 hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary"
                    >
                      {r.buyer.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {r.buyer.email}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.orders.length}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.open}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-mono">
                    {formatNPR(r.committedNpr)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-mono text-muted-foreground">
                    {formatNPR(r.awaitingNpr)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {r.quotations.length}
                    <span className="block text-xs text-muted-foreground">
                      {r.quotesAccepted} accepted
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {r.lastOrderAt ? (
                      formatDate(r.lastOrderAt)
                    ) : (
                      <span className="text-muted-foreground">No orders</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge variant={r.buyer.active ? "success" : "muted"}>
                      {r.buyer.active ? "Active" : "Suspended"}
                    </StatusBadge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </TableCard>
    </div>
  );
}
