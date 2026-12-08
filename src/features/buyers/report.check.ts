// Run: npx tsx src/features/buyers/report.check.ts
import assert from "node:assert/strict";
import { buyerReports, orderStage } from "./report";
import { orders, quotations, users } from "@/mocks/data";

const rows = buyerReports(users, orders, quotations);
assert.equal(rows.length, users.filter((u) => u.role === "buyer").length, "every buyer gets a row, even with no orders");
assert.ok(rows.every((r) => r.buyer.role === "buyer"));
assert.equal(rows.reduce((a, r) => a + r.orders.length, 0), orders.length, "every order belongs to exactly one buyer");

const anita = rows.find((r) => r.buyer.id === "u1")!;
assert.equal(anita.committedNpr, 189600 + 142500 + 34500 + 95000 + 193500 + 15600 + 76000, "in transit, delivered and assigned count; unpriced enquiries don't");
assert.equal(anita.open, 4);
assert.equal(anita.delivered, 5);
assert.equal(anita.lastOrderAt, orders.find((o) => o.id === "o5")!.createdAt, "newest order first");

const gita = rows.find((r) => r.buyer.id === "u11")!;
assert.equal(gita.committedNpr, 0, "a failed delivery is not spend");
assert.equal(gita.failed, 1);
assert.equal(orderStage("quotation_received"), "Awaiting decision");
assert.equal(orderStage("failed_delivery"), "Closed without delivery");
assert.deepEqual(rows.map((r) => r.committedNpr), [...rows.map((r) => r.committedNpr)].sort((a, b) => b - a), "highest spend first");

console.log("buyer report: all checks passed");
