"use client";
import Link from "next/link";
import { Package, Users, Wallet, Warehouse } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RoadConditionsTable } from "@/components/logistics/fleet-tables";
import { Skeleton } from "@/components/ui/skeleton";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";
import { AddUserDialog, ReportRoadDialog } from "@/features/create/create-dialogs";
import { useRoadConditions } from "@/lib/api/hooks";

const ICONS = { users: <Users />, suppliers: <Warehouse />, products: <Package />, gov: <Wallet /> };
const NEEDS_ATTENTION = ["active_closure", "unverified", "current"];

export default function AdminOverview() {
  const { data: roads, isLoading } = useRoadConditions();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Platform health across marketplace and logistics."
        action={
          <div className="flex flex-wrap gap-2">
            <ReportRoadDialog reporter="Admin" variant="outline" />
            <AddUserDialog />
          </div>
        }
      />

      <OverviewDashboard role="admin" icons={ICONS} />

      <Card className="gap-0 overflow-hidden">
        <CardHeader className="flex-row items-center justify-between border-b py-4 [.border-b]:pb-4">
          <CardTitle>Road conditions needing attention</CardTitle>
          <Button variant="ghost" size="sm" asChild><Link href="/admin/dispatcher/area?tab=reports">View all</Link></Button>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (
            <RoadConditionsTable reports={(roads ?? []).filter((r) => NEEDS_ATTENTION.includes(r.state))} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
