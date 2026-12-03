"use client";
import { BadgeCheck } from "lucide-react";
import type { VehicleAvailability } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { AvailabilityBadge } from "@/components/common/status-badge";
import { UpdateAvailabilityDialog } from "@/features/create/create-dialogs";
import { useVehicles } from "@/lib/api/hooks";
import { formatNumber, sentenceFromSnake } from "@/lib/formatting";

const ORDER: VehicleAvailability[] = ["available", "reserved", "assigned", "on_delivery", "under_maintenance", "inactive"];
const BUSY: VehicleAvailability[] = ["assigned", "on_delivery"];

export default function TransportAvailabilityPage() {
  const { data, isLoading } = useVehicles();
  const vehicles = [...(data ?? [])].sort((a, b) => ORDER.indexOf(a.availability) - ORDER.indexOf(b.availability));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Availability"
        description="Which vehicles can take a job today. Vehicles on a job free up when the delivery finishes."
        action={<UpdateAvailabilityDialog />}
      />

      {isLoading ? (
        <Skeleton className="h-20 rounded-xl" />
      ) : (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-xs sm:grid-cols-3 xl:grid-cols-6">
          {ORDER.map((s) => (
            <div key={s} className="bg-card px-4 py-3.5">
              <dt className="text-xs text-muted-foreground">{sentenceFromSnake(s)}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">{vehicles.filter((v) => v.availability === s).length}</dd>
            </div>
          ))}
        </dl>
      )}

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead className="text-right">Payload</TableHead>
                  <TableHead>Availability</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <span className="flex items-center gap-1.5 font-mono text-xs">
                        {v.registration}
                        {v.verified ? <BadgeCheck className="size-3.5 text-success" aria-label="Verified" /> : null}
                      </span>
                      <span className="block text-xs text-muted-foreground">{v.typeLabel}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{v.providerName}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(v.maxPayloadKg)} kg</TableCell>
                    <TableCell><AvailabilityBadge status={v.availability} /></TableCell>
                    <TableCell className="text-right">
                      {BUSY.includes(v.availability) ? (
                        <span className="text-xs text-muted-foreground">On a job</span>
                      ) : (
                        <UpdateAvailabilityDialog vehicle={v} />
                      )}
                    </TableCell>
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
