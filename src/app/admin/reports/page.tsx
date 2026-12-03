"use client";
import { Package, Truck, Wallet, CircleCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/common/misc";
import { RankedBars, SegmentBar, formatValue } from "@/components/charts";
import { ChartCard } from "@/features/overview/overview-dashboard";
import { Downloads, day, downloadCsv, tally } from "@/features/reports/reports";
import { useOrders, useRoadConditions, useSuppliers, useUsers, useVehicles } from "@/lib/api/hooks";
import { sentenceFromSnake } from "@/lib/formatting";

const yesNo = (b: boolean) => (b ? "Yes" : "No");

export default function AdminReportsPage() {
  const orders = useOrders().data;
  const vehicles = useVehicles().data;
  const roads = useRoadConditions().data;
  const suppliers = useSuppliers().data;
  const users = useUsers().data;

  if (!orders || !vehicles || !roads || !suppliers || !users) {
    return (
      <div className="space-y-6">
        <PageHeader title="Reports" description="Figures from live platform data. Download any dataset as a CSV file." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const priced = orders.filter((o) => o.total != null);
  const value = priced.reduce((a, o) => a + (o.total ?? 0), 0);

  const datasets = [
    {
      key: "orders", title: "Orders", description: "Every order with its status, destination and value.", count: orders.length,
      download: () =>
        downloadCsv("orders", orders, [
          ["Order", (o) => o.code], ["Product", (o) => o.productName], ["Supplier", (o) => o.supplierName],
          ["Quantity", (o) => o.quantity], ["Unit", (o) => o.unit], ["Destination", (o) => o.destinationDistrict],
          ["Status", (o) => sentenceFromSnake(o.status)], ["Total (NPR)", (o) => o.total],
          ["Vehicle", (o) => o.assignedVehicle?.registration], ["Driver", (o) => o.driverName], ["Created", (o) => day(o.createdAt)],
        ]),
    },
    {
      key: "vehicles", title: "Vehicles", description: "Fleet with payload, fuel figures and availability.", count: vehicles.length,
      download: () =>
        downloadCsv("vehicles", vehicles, [
          ["Registration", (v) => v.registration], ["Type", (v) => v.typeLabel], ["Make", (v) => v.make], ["Model", (v) => v.model],
          ["Provider", (v) => v.providerName], ["Max payload (kg)", (v) => v.maxPayloadKg],
          ["Fuel loaded (L/100 km)", (v) => v.loadedFuelPer100], ["Fuel empty (L/100 km)", (v) => v.emptyFuelPer100],
          ["Availability", (v) => sentenceFromSnake(v.availability)], ["Verified", (v) => yesNo(v.verified)],
        ]),
    },
    {
      key: "road-reports", title: "Road reports", description: "Current and historical road conditions, with confidence.", count: roads.length,
      download: () =>
        downloadCsv("road-reports", roads, [
          ["Road", (r) => r.roadName], ["Condition", (r) => sentenceFromSnake(r.condition)], ["Severity", (r) => sentenceFromSnake(r.severity)],
          ["Reporter", (r) => r.reporter], ["Reported", (r) => day(r.reportedAt)], ["Verified", (r) => yesNo(r.verified)],
          ["Confidence", (r) => sentenceFromSnake(r.confidence)], ["State", (r) => sentenceFromSnake(r.state)],
          ["Expected to clear", (r) => (r.expectedExpiry ? day(r.expectedExpiry) : "")],
        ]),
    },
    {
      key: "suppliers", title: "Suppliers", description: "Businesses selling on the marketplace and their verification.", count: suppliers.length,
      download: () =>
        downloadCsv("suppliers", suppliers, [
          ["Supplier", (s) => s.name], ["District", (s) => s.district], ["Verified", (s) => yesNo(s.verified)],
          ["Rating", (s) => s.rating], ["Products", (s) => s.productCount],
        ]),
    },
    {
      key: "users", title: "Users", description: "Accounts by role and whether they are active.", count: users.length,
      download: () =>
        downloadCsv("users", users, [
          ["Name", (u) => u.name], ["Email", (u) => u.email], ["Role", (u) => sentenceFromSnake(u.role)], ["Active", (u) => yesNo(u.active)],
        ]),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Figures from live platform data. Download any dataset as a CSV file." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Order value" value={formatValue(value, "npr", true)} sub={`${priced.length} priced orders`} icon={<Wallet />} />
        <StatCard label="Orders" value={orders.length} sub="All stages" icon={<Package />} />
        <StatCard
          label="Delivered"
          value={orders.filter((o) => o.status === "delivered").length}
          sub="Completed deliveries"
          icon={<CircleCheck />}
        />
        <StatCard
          label="Vehicles available"
          value={vehicles.filter((v) => v.availability === "available").length}
          sub={`of ${vehicles.length} in the fleet`}
          icon={<Truck />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Order value by supplier" caption="Priced orders only. Orders awaiting a quote are left out.">
          <RankedBars items={tally(priced, (o) => o.supplierName, (o) => o.total ?? 0)} format="npr" />
        </ChartCard>
        <ChartCard title="Orders by destination" caption="Delivery district of every order">
          <RankedBars items={tally(orders, (o) => o.destinationDistrict)} format="number" />
        </ChartCard>
        <ChartCard title="Fleet availability" caption="All registered vehicles right now">
          <SegmentBar label="Fleet availability" parts={tally(vehicles, (v) => sentenceFromSnake(v.availability))} />
        </ChartCard>
        <ChartCard title="Road reports by state" caption="Current, closed, unverified and past reports">
          <SegmentBar label="Road reports by state" parts={tally(roads, (r) => sentenceFromSnake(r.state))} />
        </ChartCard>
      </div>

      <Downloads datasets={datasets} />
    </div>
  );
}
