import type { Datum, OrderStatus, Overview, Role } from "@/types";
import { orders, products, quotations, roadConditions, suppliers, users, vehicles } from "@/mocks/data";
import { sentenceFromSnake } from "@/lib/formatting";
import { quotationState } from "@/lib/quotations";

/* Sample history for the development preview. Live counts below are derived from the mock arrays,
   so anything created in the dashboards shows up here. */

function lastMonths(n: number): string[] {
  const d = new Date();
  return Array.from({ length: n }, (_, i) =>
    new Date(d.getFullYear(), d.getMonth() - (n - 1 - i), 1).toLocaleString("en-GB", { month: "short" }),
  );
}

function lastDays(n: number): string[] {
  const d = Date.now();
  return Array.from({ length: n }, (_, i) =>
    new Date(d - (n - 1 - i) * 86_400_000).toLocaleString("en-GB", { day: "numeric", month: "short" }),
  );
}

const zip = (labels: string[], values: number[]): Datum[] => labels.map((label, i) => ({ label, value: values[i] }));
const pct = (now: number, prev: number) => Math.round(((now - prev) / prev) * 1000) / 10;
const count = (statuses: OrderStatus[]) => orders.filter((o) => statuses.includes(o.status)).length;

const ENQUIRY: OrderStatus[] = ["enquiry_submitted", "awaiting_supplier"];
const QUOTED: OrderStatus[] = ["quotation_received", "awaiting_buyer_approval"];
const MOVING: OrderStatus[] = ["confirmed", "awaiting_dispatch", "assigned", "ready_for_pickup", "picked_up", "in_transit"];
const QUEUE: OrderStatus[] = ["confirmed", "awaiting_dispatch", "quotation_received", "awaiting_buyer_approval"];

function orderStages(): Datum[] {
  return [
    { label: "Enquiry", value: count(ENQUIRY) },
    { label: "Quotation", value: count(QUOTED) },
    { label: "Moving", value: count(MOVING) },
    { label: "Delivered", value: count(["delivered"]) },
  ];
}

function groupBy<T>(items: T[], key: (t: T) => string): Datum[] {
  const m = new Map<string, number>();
  for (const it of items) m.set(key(it), (m.get(key(it)) ?? 0) + 1);
  return [...m].map(([label, value]) => ({ label, value }));
}

export function buildOverview(role: Role): Overview {
  const months = lastMonths(8);
  switch (role) {
    case "buyer": {
      const spend = [182000, 240500, 205000, 318000, 276400, 352000, 298500, 412600];
      return {
        stats: [
          { key: "active", label: "Active orders", value: count([...ENQUIRY, ...QUOTED, ...MOVING]), format: "number", note: "Enquiry to delivery" },
          { key: "quotes", label: "Open quotations", value: quotations.filter((q) => quotationState(q) === "awaiting_buyer").length, format: "number", note: "Waiting for your decision" },
          { key: "transit", label: "In transit", value: count(["in_transit"]), format: "number", note: "On the road right now" },
          {
            key: "spend", label: "Spend this month", value: spend.at(-1)!, format: "npr",
            delta: { pct: pct(spend.at(-1)!, spend.at(-2)!), period: "last month" }, trend: spend,
          },
        ],
        trend: { title: "Monthly spend", caption: "Materials, hire and delivery, last 8 months", format: "npr", kind: "area", points: zip(months, spend) },
        ranking: {
          title: "Spend by category", caption: "Last 90 days", format: "npr",
          items: [
            { label: "Steel & rebar", value: 486000 },
            { label: "Cement", value: 312400 },
            { label: "Aggregates & sand", value: 168900 },
            { label: "Machinery hire", value: 142000 },
            { label: "Bricks & blocks", value: 96500 },
          ],
        },
        mix: { title: "Orders by stage", caption: "All open and completed orders", parts: orderStages() },
      };
    }
    case "supplier": {
      const revenue = [612000, 588000, 705500, 742000, 690400, 815000, 868200, 924500];
      return {
        stats: [
          { key: "products", label: "Products listed", value: products.length, format: "number", note: "Visible in the marketplace" },
          { key: "stock", label: "In stock", value: products.filter((p) => p.availability === "in_stock").length, format: "number", note: "Ready to ship today" },
          { key: "enquiries", label: "Open enquiries", value: count([...ENQUIRY, ...QUOTED]), format: "number", note: "Need a quote or reply" },
          {
            key: "revenue", label: "Revenue this month", value: revenue.at(-1)!, format: "npr",
            delta: { pct: pct(revenue.at(-1)!, revenue.at(-2)!), period: "last month", upIsGood: true }, trend: revenue,
          },
        ],
        trend: { title: "Monthly revenue", caption: "Confirmed orders, last 8 months", format: "npr", kind: "area", points: zip(months, revenue) },
        ranking: {
          title: "Top products", caption: "Revenue, last 90 days", format: "npr",
          items: [
            { label: "OPC 53-grade cement", value: 1284000 },
            { label: "TMT rebar 16 mm", value: 1046500 },
            { label: "Crushed stone 20 mm", value: 498200 },
            { label: "Machine-made brick", value: 352800 },
            { label: "River sand (fine)", value: 214600 },
          ],
        },
        mix: {
          title: "Catalogue availability", caption: "Share of listed products",
          parts: (["in_stock", "low_stock", "made_to_order", "out_of_stock"] as const).map((a) => ({
            label: sentenceFromSnake(a), value: products.filter((p) => p.availability === a).length,
          })),
        },
      };
    }
    case "transport": {
      const weeks = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"];
      const trips = [38, 42, 35, 47, 51, 44, 56, 61];
      const busy = vehicles.filter((v) => ["on_delivery", "assigned", "reserved"].includes(v.availability)).length;
      return {
        stats: [
          { key: "vehicles", label: "Vehicles", value: vehicles.length, format: "number", note: `${vehicles.filter((v) => !v.verified).length} awaiting verification` },
          { key: "available", label: "Available now", value: vehicles.filter((v) => v.availability === "available").length, format: "number", note: "Free to assign" },
          { key: "util", label: "Fleet utilisation", value: Math.round((busy / Math.max(vehicles.length, 1)) * 100), format: "percent", note: "On delivery, assigned or reserved" },
          {
            key: "trips", label: "Trips this week", value: trips.at(-1)!, format: "number",
            delta: { pct: pct(trips.at(-1)!, trips.at(-2)!), period: "last week", upIsGood: true }, trend: trips,
          },
        ],
        trend: { title: "Trips per week", caption: "Completed deliveries, last 8 weeks", format: "number", kind: "column", points: zip(weeks, trips) },
        ranking: {
          title: "Distance by vehicle", caption: "Kilometres this month", format: "km",
          items: vehicles.slice(0, 6).map((v, i) => ({ label: v.registration, value: [1840, 1520, 1310, 980, 760, 420][i] })),
        },
        mix: {
          title: "Fleet status", caption: "Vehicles right now",
          parts: (["available", "on_delivery", "reserved", "under_maintenance"] as const).map((a) => ({
            label: sentenceFromSnake(a), value: vehicles.filter((v) => v.availability === a).length,
          })),
        },
      };
    }
    case "admin": {
      const gov = [3_120_000, 3_480_000, 3_210_000, 4_050_000, 4_420_000, 4_180_000, 4_960_000, 5_340_000];
      return {
        stats: [
          { key: "users", label: "Users", value: users.length, format: "number", note: `${users.filter((u) => !u.active).length} suspended` },
          { key: "suppliers", label: "Suppliers", value: suppliers.length, format: "number", note: `${suppliers.filter((s) => s.verified).length} verified` },
          { key: "products", label: "Products", value: products.length, format: "number", note: "Materials and machinery" },
          {
            key: "gov", label: "Order value this month", value: gov.at(-1)!, format: "npr",
            delta: { pct: pct(gov.at(-1)!, gov.at(-2)!), period: "last month", upIsGood: true }, trend: gov,
          },
        ],
        trend: { title: "Order value", caption: "All confirmed orders, last 8 months", format: "npr", kind: "area", points: zip(months, gov) },
        ranking: {
          title: "Orders by district", caption: "Last 90 days", format: "number",
          items: [
            { label: "Kathmandu", value: 214 },
            { label: "Lalitpur", value: 162 },
            { label: "Bhaktapur", value: 98 },
            { label: "Kavrepalanchok", value: 41 },
            { label: "Nuwakot", value: 17 },
          ],
        },
        mix: {
          title: "Users by role", caption: "All accounts",
          parts: groupBy(users, (u) => (["dispatcher", "driver", "admin"].includes(u.role) ? "Staff" : sentenceFromSnake(u.role))),
        },
      };
    }
    case "dispatcher": {
      const delivered = [6, 9, 7, 11, 8, 12, 10, 9, 13, 11, 14, 12, 15, 13];
      const exceptions = roadConditions.filter((r) => r.state === "active_closure" || r.state === "unverified").length;
      return {
        stats: [
          { key: "queue", label: "In queue", value: count(QUEUE), format: "number", note: "Awaiting route and vehicle" },
          { key: "transit", label: "In transit", value: count(["in_transit"]), format: "number", note: "Vehicles on the road" },
          {
            key: "today", label: "Delivered today", value: delivered.at(-1)!, format: "number",
            delta: { pct: pct(delivered.at(-1)!, delivered.at(-2)!), period: "yesterday", upIsGood: true }, trend: delivered,
          },
          { key: "exceptions", label: "Road exceptions", value: exceptions, format: "number", note: "Closures and unverified reports" },
        ],
        trend: { title: "Deliveries per day", caption: "Last 14 days", format: "number", kind: "column", points: zip(lastDays(14), delivered) },
        ranking: {
          title: "Average delay by corridor", caption: "Minutes over estimate, last 30 days", format: "number",
          items: [
            { label: "Balaju bypass", value: 34 },
            { label: "Satdobato–Godawari", value: 22 },
            { label: "Chobhar–Dakshinkali", value: 18 },
            { label: "Araniko Highway", value: 11 },
            { label: "Ring Road", value: 7 },
          ],
        },
        mix: {
          title: "Delivery outcomes", caption: "Last 30 days",
          parts: [
            { label: "On time", value: 268 },
            { label: "Late", value: 41 },
            { label: "Rescheduled", value: 12 },
            { label: "Failed", value: 4 },
          ],
        },
      };
    }
    case "driver": {
      const trips = [3, 4, 2, 5, 4, 3, 2];
      return {
        stats: [
          { key: "trips", label: "Trips this week", value: trips.reduce((a, b) => a + b, 0), format: "number" },
          { key: "km", label: "Distance", value: 412, format: "km" },
          { key: "ontime", label: "On time", value: 92, format: "percent" },
        ],
        trend: { title: "Trips per day", caption: "This week", format: "number", kind: "column", points: zip(lastDays(7), trips) },
      };
    }
  }
}
