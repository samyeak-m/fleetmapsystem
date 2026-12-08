"use client";
import { PageHeader } from "@/components/layout/page-header";
import { NewEnquiryDialog } from "@/features/create/create-dialogs";
import { Card, CardContent } from "@/components/ui/card";
import { OrdersTable } from "@/components/logistics/orders-table";
import { EmptyState } from "@/components/common/misc";
import { Skeleton } from "@/components/ui/skeleton";
import { ClipboardList } from "lucide-react";
import { useOrders } from "@/lib/api/hooks";

const ENQUIRY_STATES = ["enquiry_submitted", "awaiting_supplier", "quotation_received", "awaiting_buyer_approval"];

export default function BuyerEnquiriesPage() {
  const { data, isLoading } = useOrders();
  const enquiries = data?.filter((o) => ENQUIRY_STATES.includes(o.status)) ?? [];
  return (
    <div>
      <PageHeader title="Enquiries" description="Requests awaiting a supplier response or your approval." action={<NewEnquiryDialog />} />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : enquiries.length ? (
            <OrdersTable detailPath="/buyer/orders" orders={enquiries} />
          ) : (
            <EmptyState icon={<ClipboardList />} title="No open enquiries" className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
