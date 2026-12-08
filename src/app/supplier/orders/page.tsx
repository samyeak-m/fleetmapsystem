"use client";
import * as React from "react";
import { Package } from "lucide-react";
import type { OrderStatus } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CountTabs, EmptyState } from "@/components/common/misc";
import { OrdersTable } from "@/components/logistics/orders-table";
import { useOrders } from "@/lib/api/hooks";

const GROUPS = {
  prepare: { label: "To prepare", statuses: ["confirmed", "awaiting_dispatch", "assigned", "ready_for_pickup"] },
  road: { label: "On the road", statuses: ["picked_up", "in_transit"] },
  delivered: { label: "Delivered", statuses: ["delivered"] },
  missed: { label: "Not delivered", statuses: ["failed_delivery", "cancelled", "rejected"] },
} satisfies Record<string, { label: string; statuses: OrderStatus[] }>;

type Group = keyof typeof GROUPS;
const ALL = Object.values(GROUPS).flatMap((g) => g.statuses as OrderStatus[]);

export default function SupplierOrdersPage() {
  const { data, isLoading } = useOrders();
  const [filter, setFilter] = React.useState<Group | "all">("all");
  const orders = (data ?? []).filter((o) => ALL.includes(o.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const inGroup = (g: Group) => orders.filter((o) => (GROUPS[g].statuses as OrderStatus[]).includes(o.status));
  const shown = filter === "all" ? orders : inGroup(filter);

  return (
    <div className="space-y-6">
      <PageHeader title="Orders" description="Confirmed orders, from preparing the load to delivery." />

      {isLoading ? (
        <Skeleton className="h-20 rounded-xl" />
      ) : (
        <CountTabs
          label="Filter orders"
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: "all", label: "All", count: orders.length },
            ...(Object.keys(GROUPS) as Group[]).map((g) => ({ key: g, label: GROUPS[g].label, count: inGroup(g).length })),
          ]}
        />
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : shown.length ? (
            <OrdersTable detailPath="/supplier/orders" orders={shown} />
          ) : (
            <EmptyState icon={<Package />} title="Nothing here" description="No orders match this filter." className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
