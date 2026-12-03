"use client";
import type { DriverStatus } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/misc";
import { StatusBadge } from "@/components/common/status-badge";
import { AddDriverDialog } from "@/features/create/create-dialogs";
import { useDrivers } from "@/lib/api/hooks";
import { formatDate, sentenceFromSnake } from "@/lib/formatting";
import { Users } from "lucide-react";

const STATUS: Record<DriverStatus, "success" | "info" | "muted" | "secondary"> = {
  on_duty: "success",
  on_delivery: "info",
  off_duty: "muted",
  on_leave: "secondary",
};

function daysUntil(isoDate: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${isoDate}T00:00:00`).getTime() - start.getTime()) / 86_400_000);
}

function LicenceExpiry({ date }: { date: string }) {
  const days = daysUntil(date);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>{formatDate(date)}</span>
      {days < 0 ? (
        <StatusBadge variant="destructive">Expired</StatusBadge>
      ) : days <= 30 ? (
        <StatusBadge variant="warning">{days === 0 ? "Expires today" : `Expires in ${days} ${days === 1 ? "day" : "days"}`}</StatusBadge>
      ) : null}
    </span>
  );
}

export default function TransportDriversPage() {
  const { data, isLoading } = useDrivers();
  return (
    <div>
      <PageHeader
        title="Drivers"
        description="Drivers on your roster. Only on-duty drivers with a valid licence can be assigned."
        action={<AddDriverDialog />}
      />
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : data?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Driver</TableHead>
                  <TableHead>Licence</TableHead>
                  <TableHead>Licence expiry</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <span className="block font-medium">{d.name}</span>
                      <span className="block text-xs text-muted-foreground tabular-nums">{d.phone}</span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{d.licenceNumber}</TableCell>
                    <TableCell><LicenceExpiry date={d.licenceExpiry} /></TableCell>
                    <TableCell>
                      {d.vehicleRegistration ? (
                        <span className="font-mono text-xs">{d.vehicleRegistration}</span>
                      ) : (
                        <span className="text-muted-foreground">Not assigned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge variant={STATUS[d.status]}>{sentenceFromSnake(d.status)}</StatusBadge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState icon={<Users />} title="No drivers yet" description="Add a driver to start assigning deliveries." className="m-4" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
