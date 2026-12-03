"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { RatesTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { useRates } from "@/lib/api/hooks";
import { AddRateDialog } from "@/features/create/create-dialogs";

export default function AdminRatesPage() {
  const { data, isLoading } = useRates();
  return (
    <div>
      <PageHeader title="Fuel & pricing rates" description="Versioned rates. A rate change does not alter existing quotations." action={<AddRateDialog />} />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <RatesTable rates={data ?? []} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
