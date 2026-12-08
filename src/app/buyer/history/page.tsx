"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { OrdersTable } from "@/components/logistics/orders-table";
import { EmptyState } from "@/components/common/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { History } from "lucide-react";
import { useOrders } from "@/lib/api/hooks";

export default function BuyerHistoryPage() {
  const { data, isLoading } = useOrders();
  const done = data?.filter((o) => ["delivered", "cancelled", "rejected", "failed_delivery"].includes(o.status)) ?? [];
  return (
    <div>
      <PageHeader title="Delivery history" description="Completed, cancelled and failed deliveries." />
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : done.length ? (
            <OrdersTable detailPath="/buyer/orders" orders={done} />
          ) : (
            <EmptyState icon={<History />} title="No past deliveries" className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
