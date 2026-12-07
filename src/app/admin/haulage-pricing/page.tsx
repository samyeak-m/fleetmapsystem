"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FormDialog } from "@/features/create/create-dialogs";
import { useHaulPricing, useUpdateHaulPricing } from "@/lib/api/haul-hooks";
import type { PricingUpdate } from "@/lib/api/haul-types";
import { formatNumber, freshnessLabel } from "@/lib/formatting";
import { PRICING_LIMITS } from "@/lib/network/limits";
import type { PricingConfig } from "@/lib/network/types";

type Key = keyof typeof PRICING_LIMITS;

const GROUPS: { title: string; keys: Key[] }[] = [
  { title: "Running", keys: ["fuel_price_npr", "driver_allowance_per_day_npr", "helper_allowance_per_day_npr", "working_hours_per_day"] },
  { title: "Handling", keys: ["loading_per_tonne_npr", "unloading_per_tonne_npr", "transfer_handling_per_tonne_npr", "transfer_fixed_npr", "toll_per_leg_npr"] },
  { title: "Road surcharges and margin", keys: ["surcharge_good_percent", "surcharge_caution_percent", "surcharge_difficult_percent", "misc_percent", "margin_percent"] },
];

export default function HaulagePricingPage() {
  const { data, isLoading } = useHaulPricing();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Haulage pricing"
        description="The rates the pricing engine applies to every truck leg and truck change. New plans use them at once; booked deliveries keep their quoted price."
        action={data ? <EditPricing config={data} /> : null}
      />
      {isLoading || !data ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {GROUPS.map((g) => (
              <Card key={g.title}>
                <CardHeader><CardTitle className="text-base">{g.title}</CardTitle></CardHeader>
                <CardContent>
                  <dl className="divide-y divide-border text-sm">
                    {g.keys.map((k) => (
                      <div key={k} className="flex items-baseline justify-between gap-4 py-2">
                        <dt className="text-muted-foreground">{PRICING_LIMITS[k][0]}</dt>
                        <dd className="whitespace-nowrap font-mono">{formatNumber(data[k], 2)}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Pricing {freshnessLabel(data.updated_at).text}.</p>
        </>
      )}
    </div>
  );
}

function EditPricing({ config }: { config: PricingConfig }) {
  const update = useUpdateHaulPricing();
  const keys = GROUPS.flatMap((g) => g.keys);
  return (
    <FormDialog
      title="Edit haulage pricing"
      description="Amounts are in NPR. Percentages run from 0 to 100."
      trigger={<Button>Edit pricing</Button>}
      submitLabel="Save pricing"
      successMessage="Pricing saved. New plans use it now."
      fields={keys.map((k) => {
        const [label, min, max] = PRICING_LIMITS[k];
        return { name: k, label, type: "number" as const, required: true, min, max, step: "any", half: true, defaultValue: String(config[k]) };
      })}
      onSubmit={(v) => update.mutateAsync(Object.fromEntries(keys.map((k) => [k, Number(v[k])])) as PricingUpdate)}
    />
  );
}
