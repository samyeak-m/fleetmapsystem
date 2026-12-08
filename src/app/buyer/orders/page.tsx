"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { OrdersTable } from "@/components/logistics/orders-table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { Package } from "lucide-react";
import { useOrders } from "@/lib/api/hooks";
import { NewEnquiryDialog } from "@/features/create/create-dialogs";

export default function BuyerOrdersPage() {
  const { data: orders, isLoading } = useOrders();
  return (
    <div>
      <PageHeader title="Orders" description="All your orders and their current status." action={<NewEnquiryDialog />} />
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : orders && orders.length ? (
            <OrdersTable detailPath="/buyer/orders" orders={orders} />
          ) : (
            <EmptyState icon={<Package />} title="No orders yet" description="Start from the marketplace." className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
