"use client";
import { PageHeader } from "@/components/layout/page-header";
import { AddRateDialog } from "@/features/create/create-dialogs";
import { Card, CardContent } from "@/components/ui/card";
import { RatesTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { useRates } from "@/lib/api/hooks";

export default function TransportRatesPage() {
  const { data, isLoading } = useRates();
  return (
    <div>
      <PageHeader title="Transport rates" description="Operating rates used in delivery estimates. Freshness is shown so stale rates are visible." action={<AddRateDialog />} />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <RatesTable rates={data ?? []} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
