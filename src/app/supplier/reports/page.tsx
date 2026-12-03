"use client";
import { CircleCheck, ClipboardList, PackageOpen, Wallet } from "lucide-react";
import type { Datum, OrderStatus } from "@/types";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/common/misc";
import { RankedBars, SegmentBar, formatValue } from "@/components/charts";
import { ChartCard } from "@/features/overview/overview-dashboard";
import { Downloads, day, downloadCsv, tally } from "@/features/reports/reports";
import { useOrders, useProducts, useQuotations } from "@/lib/api/hooks";
import { formatNumber, sentenceFromSnake } from "@/lib/formatting";
import { currentVersion, quotationState } from "@/lib/quotations";

const ENQUIRY: OrderStatus[] = ["enquiry_submitted", "awaiting_supplier"];
const QUOTED: OrderStatus[] = ["quotation_received", "awaiting_buyer_approval"];
const BOOKED: OrderStatus[] = ["confirmed", "awaiting_dispatch", "assigned", "ready_for_pickup", "picked_up", "in_transit"];
const MISSED: OrderStatus[] = ["failed_delivery", "cancelled", "rejected"];

function stage(s: OrderStatus) {
  if (ENQUIRY.includes(s)) return "Enquiry";
  if (QUOTED.includes(s)) return "Quoted";
  if (BOOKED.includes(s)) return "In progress";
  if (s === "delivered") return "Delivered";
  return MISSED.includes(s) ? "Not delivered" : "Draft";
}

const STAGES = ["Enquiry", "Quoted", "In progress", "Delivered", "Not delivered", "Draft"];
const OUTCOMES = ["Awaiting buyer", "Accepted", "Expired", "Rejected"];
// Colour follows the category, so keep lifecycle order instead of tally's by-size order.
const inOrder = (parts: Datum[], order: string[]) => [...parts].sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));

const sum = (xs: { total: number | null }[]) => xs.reduce((a, o) => a + (o.total ?? 0), 0);

export default function SupplierReportsPage() {
  const orders = useOrders().data;
  const quotations = useQuotations().data;
  const products = useProducts({ perPage: 100 }).data?.items;

  if (!orders || !quotations || !products) {
    return (
      <div className="space-y-6">
        <PageHeader title="Sales reports" description="Sales, open orders and quotations. Download any list as a CSV file." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const delivered = orders.filter((o) => o.status === "delivered");
  const booked = orders.filter((o) => BOOKED.includes(o.status));
  const failed = orders.filter((o) => o.status === "failed_delivery").length;
  const finished = delivered.length + failed;

  const datasets = [
    {
      key: "orders", title: "Orders", description: "Every order with its stage, destination and value.", count: orders.length,
      download: () =>
        downloadCsv("sales-orders", orders, [
          ["Order", (o) => o.code], ["Product", (o) => o.productName], ["Quantity", (o) => o.quantity], ["Unit", (o) => o.unit],
          ["Destination", (o) => o.destinationDistrict], ["Status", (o) => sentenceFromSnake(o.status)],
          ["Total (NPR)", (o) => o.total], ["Created", (o) => day(o.createdAt)], ["Finished", (o) => (o.finishedAt ? day(o.finishedAt) : "")],
        ]),
    },
    {
      key: "quotations", title: "Quotations", description: "Prices sent to buyers and whether they were accepted.", count: quotations.length,
      download: () =>
        downloadCsv("quotations", quotations, [
          ["Quotation", (q) => q.code], ["Product", (q) => q.productName], ["Quantity", (q) => q.quantity], ["Unit", (q) => q.unit],
          ["Destination", (q) => q.destinationDistrict], ["Version", (q) => q.currentVersion],
          ["Total (NPR)", (q) => currentVersion(q).total], ["Valid until", (q) => day(currentVersion(q).validUntil)],
          ["Status", (q) => sentenceFromSnake(quotationState(q))],
        ]),
    },
    {
      key: "products", title: "Products", description: "Catalogue with price, minimum order and stock level.", count: products.length,
      download: () =>
        downloadCsv("products", products, [
          ["Product", (p) => p.name], ["Category", (p) => p.categoryName], ["Warehouse", (p) => p.warehouseName],
          ["Price (NPR)", (p) => p.price], ["Unit", (p) => p.unit], ["Minimum order", (p) => p.minOrderQty],
          ["Stock level", (p) => sentenceFromSnake(p.availability)],
        ]),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Sales reports" description="Sales, open orders and quotations. Download any list as a CSV file." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Delivered sales" value={formatValue(sum(delivered), "npr", true)} sub={`${delivered.length} delivered orders`} icon={<Wallet />} />
        <StatCard label="Order book" value={formatValue(sum(booked), "npr", true)} sub={`${booked.length} confirmed, not yet delivered`} icon={<PackageOpen />} />
        <StatCard
          label="Enquiries to answer"
          value={orders.filter((o) => ENQUIRY.includes(o.status)).length}
          sub="Buyers waiting for a price"
          icon={<ClipboardList />}
        />
        <StatCard
          label="Delivery success"
          value={finished ? `${Math.round((delivered.length / finished) * 100)}%` : "No data"}
          sub={`${formatNumber(delivered.length)} of ${formatNumber(finished)} finished deliveries`}
          icon={<CircleCheck />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Sales by product" caption="Delivered orders only">
          <RankedBars items={tally(delivered, (o) => o.productName, (o) => o.total ?? 0)} format="npr" />
        </ChartCard>
        <ChartCard title="Orders by destination" caption="Delivery district of every order">
          <RankedBars items={tally(orders, (o) => o.destinationDistrict)} format="number" />
        </ChartCard>
        <ChartCard title="Orders by stage" caption="From enquiry to delivery">
          <SegmentBar label="Orders by stage" parts={inOrder(tally(orders, (o) => stage(o.status)), STAGES)} />
        </ChartCard>
        <ChartCard title="Quotations by outcome" caption="Current version of every quotation">
          <SegmentBar label="Quotations by outcome" parts={inOrder(tally(quotations, (q) => sentenceFromSnake(quotationState(q))), OUTCOMES)} />
        </ChartCard>
      </div>

      <Downloads datasets={datasets} />
    </div>
  );
}
