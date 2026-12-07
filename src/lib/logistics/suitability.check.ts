// Run: npx tsx src/lib/logistics/suitability.check.ts
import assert from "node:assert/strict";
import { evaluateSuitability, tripsFor, type Cargo } from "./suitability";
import { combineCargo } from "./cargo";
import type { Product, Vehicle } from "@/types";

const truck = { maxPayloadKg: 25_000, lengthM: 10 } as Vehicle;
const clear = { hasActiveClosure: false, hasUnverifiedHazard: false, worstCondition: "good" as const };
const load = (weightKg: number, indivisible = false): Cargo => ({ weightKg, maxDimensionM: 1, indivisible, heaviestPieceKg: indivisible ? weightKg : null });
const payload = (cargo: Cargo) => evaluateSuitability(truck, cargo, clear).checks.find((c) => c.key === "payload")!;

assert.equal(tripsFor(truck, load(60_000)), 3);
assert.equal(tripsFor(truck, load(60_000, true)), 1);
assert.equal(payload(load(20_000)).status, "passed");
assert.equal(payload(load(60_000)).status, "passed", "divisible load over one truckload is split, not refused");
assert.equal(payload(load(500_001)).status, "warning", "more than 20 trips needs planning");
assert.equal(payload(load(60_000, true)).status, "failed", "one-piece machinery still can't exceed payload");
assert.equal(payload(load(24_000)).status, "warning", "near the limit");

const product = (p: Partial<Product>) => ({ specs: [], densityKgM3: null, ...p }) as unknown as Product;
const cement = product({ kind: "material", unit: "bag", specs: [{ label: "Bag weight", value: "50 kg" }] } as Partial<Product>);
const steel = product({ kind: "material", unit: "tonne" });
const sand = product({ kind: "material", unit: "m3" });
const loader = product({ kind: "machinery", unit: "day", specs: [{ label: "Operating weight", value: "8,200 kg" }, { label: "Transport length", value: "7.1 m" }] } as Partial<Product>);

const mixed = combineCargo([{ product: cement, qty: 400 }, { product: steel, qty: 5 }, { product: loader, qty: 3 }]);
assert.equal(mixed.weightKg, 20_000 + 5_000 + 8_200);
assert.equal(mixed.heaviestPieceKg, 8_200);
assert.equal(mixed.maxDimensionM, 7.1);
assert.equal(tripsFor(truck, mixed), 2, "a machine that fits rides with the split materials");
assert.equal(payload(mixed).status, "passed");
assert.equal(payload({ ...mixed, heaviestPieceKg: 30_000 }).status, "failed", "a machine heavier than the truck still fails in a mixed load");
assert.equal(combineCargo([{ product: cement, qty: 10 }, { product: sand, qty: 2 }]).weightKg, null, "one unknown weight makes the total unknown");
assert.equal(combineCargo([{ product: cement, qty: 10 }]).indivisible, false);

console.log("suitability: all checks passed");
