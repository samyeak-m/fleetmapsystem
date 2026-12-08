"use client";
import Link from "next/link";
import { Calculator, FileText, Package, Truck, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { OrdersTable } from "@/components/logistics/orders-table";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";
import { NewEnquiryDialog } from "@/features/create/create-dialogs";
import { useOrders } from "@/lib/api/hooks";

const ICONS = { active: <Package />, quotes: <FileText />, transit: <Truck />, spend: <Wallet /> };

export default function BuyerOverview() {
  const { data: orders, isLoading } = useOrders();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Your procurement and delivery at a glance."
        action={
          <div className="flex flex-wrap gap-2">
            <NewEnquiryDialog variant="outline" />
            <Button asChild><Link href="/buyer/estimates"><Calculator className="size-4" /> Calculate delivery</Link></Button>
          </div>
        }
      />

      <OverviewDashboard role="buyer" icons={ICONS} />

      <Card className="gap-0 overflow-hidden">
        <CardHeader className="flex-row items-center justify-between border-b py-4 [.border-b]:pb-4">
          <CardTitle>Recent orders</CardTitle>
          <Button variant="ghost" size="sm" asChild><Link href="/buyer/orders">View all</Link></Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <OrdersTable detailPath="/buyer/orders" orders={orders ?? []} limit={5} />
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">Development preview. Figures are sample data.</p>
    </div>
  );
}
