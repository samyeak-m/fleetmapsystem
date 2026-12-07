"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormDialog } from "@/features/create/create-dialogs";
import { useNetwork, useUpdateCategory } from "@/lib/api/haul-hooks";
import { formatNumber } from "@/lib/formatting";
import { CATEGORY_LIMITS } from "@/lib/network/limits";
import type { VehicleCategory } from "@/lib/network/types";

const FIELDS = Object.entries(CATEGORY_LIMITS) as [keyof VehicleCategory, [string, number, number]][];

export default function TruckLimitsPage() {
  const { data, isLoading } = useNetwork();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Truck limits"
        description="The size, weight and climbing limits the truck check uses for each class. A change applies to every route planned after it; booked deliveries keep their plan."
      />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Class</TableHead>
                    {FIELDS.map(([k, [label]]) => <TableHead key={k} className="whitespace-nowrap text-right">{label}</TableHead>)}
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.categories.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="whitespace-nowrap font-medium">{c.name}</TableCell>
                      {FIELDS.map(([k]) => <TableCell key={k} className="text-right font-mono">{formatNumber(c[k] as number, 2)}</TableCell>)}
                      <TableCell className="text-right"><EditClass category={c} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EditClass({ category }: { category: VehicleCategory }) {
  const update = useUpdateCategory();
  return (
    <FormDialog
      title={`Edit ${category.name}`}
      description="Every value is checked against a safe range before it is saved."
      trigger={<Button size="sm" variant="outline">Edit</Button>}
      submitLabel="Save limits"
      successMessage={`${category.name} limits saved.`}
      fields={[
        { name: "name", label: "Name", required: true, defaultValue: category.name },
        ...FIELDS.map(([k, [label, min, max]]) => ({
          name: k,
          label,
          type: "number" as const,
          required: true,
          min,
          max,
          step: "any",
          half: true,
          defaultValue: String(category[k]),
        })),
      ]}
      onSubmit={(v) =>
        update.mutateAsync({
          id: category.id,
          name: v.name,
          ...Object.fromEntries(FIELDS.map(([k]) => [k, Number(v[k])])),
        })
      }
    />
  );
}
