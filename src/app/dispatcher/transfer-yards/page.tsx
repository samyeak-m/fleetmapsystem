"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NetworkMap } from "@/features/haul/parts";
import { useNetwork } from "@/lib/api/haul-hooks";
import { formatNumber } from "@/lib/formatting";
import { CATEGORY_SHORT_LABEL } from "@/lib/network/constants";

export default function TransferYardsPage() {
  const { data, isLoading } = useNetwork();
  const yards = [...(data?.transfer_points ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  const district = (locationId: string) => data?.locations.find((l) => l.id === locationId)?.district;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transfer yards"
        description="Where cargo moves from a big highway truck to a smaller one for the mountain roads. The route engine only plans truck changes at yards that can take both classes."
      />
      {isLoading ? <Skeleton className="h-96 rounded-xl" /> : <NetworkMap segments={data?.segments ?? []} yards={yards} className="h-96" />}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Yard</TableHead>
                  <TableHead>Truck classes handled</TableHead>
                  <TableHead>Crane</TableHead>
                  <TableHead className="text-right">Yard area</TableHead>
                  <TableHead>Hours</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {yards.map((y) => (
                  <TableRow key={y.id} className="[&>td]:align-top">
                    <TableCell className="whitespace-normal max-w-72">
                      <span className="block font-medium">{y.name}</span>
                      <span className="block text-xs text-muted-foreground">{[district(y.location_id), y.notes].filter(Boolean).join(". ")}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {y.supported_categories.map((c) => <Badge key={c} variant="secondary">{CATEGORY_SHORT_LABEL[c]}</Badge>)}
                      </div>
                    </TableCell>
                    <TableCell>{y.has_crane ? <Badge variant="success">Crane on site</Badge> : <span className="text-muted-foreground">Hand or forklift</span>}</TableCell>
                    <TableCell className="text-right font-mono">{y.yard_area_sqm ? `${formatNumber(y.yard_area_sqm)} m²` : "Not recorded"}</TableCell>
                    <TableCell className="text-muted-foreground">{y.operating_hours ?? "Not recorded"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
