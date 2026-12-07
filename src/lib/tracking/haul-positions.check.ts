import assert from "node:assert/strict";
import { haulPicture, pointAlong } from "./haul-positions";
import type { DeliveryLeg, RoutePlan } from "@/lib/network/types";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const mid = pointAlong([[85, 27], [85.2, 27]], 0.5)!;
assert.ok(near(mid[0], 85.1) && near(mid[1], 27));
assert.deepEqual(pointAlong([[85, 27], [85.2, 27]], 2), [85.2, 27]);
assert.equal(pointAlong([], 0.5), null);

const seg = (id: string, geometry: [number, number][]) => ({ segment: { id, geometry }, reversed: false });
const plan = {
  from_location: { name: "Factory", latitude: 27, longitude: 85 },
  to_location: { name: "Site", latitude: 27, longitude: 85.4 },
  steps: [seg("a", [[27, 85], [27, 85.2]]), seg("b", [[27, 85.2], [27, 85.4]])],
  legs: [{ sequence: 1, segment_ids: ["a"] }, { sequence: 2, segment_ids: ["b"] }],
  transfers: [{ after_leg_sequence: 1, transfer_point_name: "Yard", location_name: "Yard town", latitude: 27, longitude: 85.2 }],
} as unknown as RoutePlan;
const now = Date.parse("2026-12-07T10:00:00Z");
const leg = (n: number, status: DeliveryLeg["status"], extra: Partial<DeliveryLeg> = {}) =>
  ({ id: `l${n}`, sequence_number: n, vehicle_id: `veh-${n}`, status, estimated_hours: 4, started_at: null, ...extra }) as DeliveryLeg;

const moving = [leg(1, "in_transit", { started_at: new Date(now - 2 * 3_600_000).toISOString() }), leg(2, "pending")];
const a = haulPicture(plan, moving, moving[0], new Map(), now);
assert.equal(a.truck?.source, "estimate");
assert.ok(near(a.truck!.lng, 85.1), `half way after 2 of 4 hours, got ${a.truck!.lng}`);
assert.equal(a.exchange?.state, "next");
assert.equal(a.exchange?.name, "Yard");
assert.equal(a.next?.source, "planned");

const late = [leg(1, "in_transit", { started_at: new Date(now - 40 * 3_600_000).toISOString() }), leg(2, "pending")];
const overdue = haulPicture(plan, late, late[0], new Map(), now).truck!;
assert.ok(overdue.lng < 85.2, "an overdue truck is never placed at the yard");
assert.equal(overdue.note, "Overdue: 40 h on the road, planned 4 h");

const arrived = [leg(1, "arrived"), leg(2, "pending")];
const b = haulPicture(plan, arrived, arrived[0], new Map(), now);
assert.equal(b.truck?.source, "status");
assert.equal(b.truck?.note, "At Yard");
assert.equal(b.exchange?.state, "now");

const gps = new Map([["veh-1", { vehicleId: "veh-1", driverId: "d", deliveryId: "x", lat: 27.01, lng: 85.05, accuracy: 9, speedKmh: null, heading: null, at: new Date(now).toISOString() }]]);
assert.equal(haulPicture(plan, moving, moving[0], gps, now).truck?.source, "gps");

const lastLeg = [leg(1, "completed"), leg(2, "loading")];
const c = haulPicture(plan, lastLeg, lastLeg[1], new Map(), now);
assert.equal(c.truck?.note, "Loading at Yard");
assert.equal(c.exchange, null);
console.log("haul-positions.check ok");
