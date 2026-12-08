import assert from "node:assert/strict";
import type { Product } from "@/types";
import type { DeliveryResult } from "@/lib/api/types";
import { listingsOf, rankSources, sourceOption } from "./source";

const listing = (id: string, price: number | null, availability: Product["availability"] = "in_stock") =>
  ({ id, name: "OPC 53", supplierName: "Himalaya", price, availability, warehouseId: `w-${id}` }) as Product;
const result = (km: number, ...fares: [number, "feasible" | "warning" | "not_feasible"][]) =>
  ({
    route: { distanceKm: km },
    estimates: fares.map(([total, verdict]) => ({ total, suitability: { verdict } })),
  }) as unknown as DeliveryResult;

const near = listing("near", 900);
const far = listing("far", 800);
const gone = listing("gone", 1, "out_of_stock");
const other = { ...listing("x", 1), name: "Sand" };

assert.deepEqual(listingsOf([near, far, gone, other], near).map((p) => p.id), ["near", "far"], "same item, stock permitting");

const a = sourceOption(near, 10, result(5, [3000, "feasible"], [1000, "not_feasible"]));
assert.equal(a.delivery, 3000, "an unsuitable vehicle's fare is never the delivery cost");
assert.equal(a.total, 12000);

const b = sourceOption(far, 10, result(90, [5000, "warning"]));
assert.equal(b.total, 13000);
assert.deepEqual(rankSources([b, a]).map((o) => o.product.id), ["near", "far"], "cheapest delivered total wins");

const c = sourceOption(far, 10, result(90, [4000, "feasible"]));
assert.equal(c.total, a.total, "cheaper material but dearer delivery: same total");
assert.deepEqual(rankSources([c, a]).map((o) => o.product.id), ["near", "far"], "a tie goes to the nearer warehouse");

const unpriced = sourceOption(listing("ask", null), 10, result(1, [100, "feasible"]));
assert.equal(unpriced.total, null, "price on request has no total");
assert.deepEqual(rankSources([unpriced, b]).map((o) => o.product.id), ["far", "ask"], "unknown totals rank last");

const pending = [sourceOption(far, 10), sourceOption(near, 10)];
assert.deepEqual(rankSources(pending).map((o) => o.product.id), ["far", "near"], "nothing known keeps catalogue order");

const stuck = sourceOption(near, 10, result(5, [1000, "not_feasible"]));
assert.equal(stuck.total, null, "no vehicle can make the trip");
console.log("source.check ok");
