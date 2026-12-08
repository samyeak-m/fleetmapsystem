// Run: npx tsx src/lib/api/adapters/haul.mock.check.ts
import assert from "node:assert/strict";
import { haulMock as api } from "./haul.mock";
import { db } from "@/lib/network/store";
import { nextLegStatus } from "@/lib/network/legs";

const rejects = async (p: Promise<unknown>, pattern: RegExp) => {
  await assert.rejects(p, (e: Error) => pattern.test(e.message));
};

async function main() {
  const net = await api.getNetwork();
  assert.equal(net.segments.length, 48);
  const site = net.projects[0];
  const factory = net.factories[0];
  const base = { customer_id: site.customer_id, project_id: site.id, factory_id: factory.id, material: "Cement", priority: "standard" as const, expected_delivery_date: null, notes: null };

  await rejects(api.createOrder({ ...base, weight_kg: 50 }), /Cargo weight/);
  await rejects(api.createOrder({ ...base, weight_kg: 10_000, expected_delivery_date: "2000-01-01" }), /past/);
  await rejects(api.createOrder({ ...base, weight_kg: 10_000, customer_id: net.customers.find((c) => c.id !== site.customer_id)!.id }), /client's sites/);

  const a = await api.createOrder({ ...base, weight_kg: 12_000 });
  const b = await api.createOrder({ ...base, weight_kg: 8_000 });
  assert.notEqual(a.order_number, b.order_number);
  await api.deleteOrder(b.id);
  const c = await api.createOrder({ ...base, weight_kg: 8_000 });
  assert.ok(!db().orders.some((o) => o.id !== c.id && o.order_number === c.order_number), "numbers stay unique after a delete");

  const d = await api.createDelivery({ order_id: a.id });
  assert.ok(d.legs.length >= 1);
  await rejects(api.createDelivery({ order_id: a.id }), /already has a delivery/);
  await rejects(api.deleteOrder(a.id), /can't be deleted/);
  assert.ok(d.legs.every((l) => !l.vehicle_id || db().vehicles.find((v) => v.id === l.vehicle_id)?.status === "assigned"));

  const r = await api.replan({ delivery_id: d.id, vehicle_overrides: { 1: "T4" } });
  assert.equal(r.id, d.id);
  assert.equal(r.legs[0].category_code, "T4");
  const held = db().vehicles.filter((v) => v.assigned_delivery_id === d.id).map((v) => v.id);
  assert.deepEqual(held.sort(), r.legs.map((l) => l.vehicle_id).filter(Boolean).sort(), "only the new chain's trucks are held");
  assert.ok((await api.getDelivery(d.id))!.events.some((e) => e.event_type === "replanned"));

  await rejects(api.advanceLeg({ delivery_id: d.id, leg_sequence: 1, leg_status: "in_transit" }), /can't be marked/);
  let cur = (await api.getDelivery(d.id))!;
  if (cur.legs.length > 1) await rejects(api.advanceLeg({ delivery_id: d.id, leg_sequence: 2, leg_status: "loading" }), /Finish leg 1/);
  for (const leg of cur.legs) {
    for (let next = nextLegStatus(leg); next; ) {
      cur = { ...cur, ...(await api.advanceLeg({ delivery_id: d.id, leg_sequence: leg.sequence_number, leg_status: next })) } as typeof cur;
      next = nextLegStatus(cur.legs.find((l) => l.sequence_number === leg.sequence_number)!);
    }
  }
  assert.equal(cur.status, "delivered");
  assert.equal(cur.progress_percent, 100);
  assert.equal(db().orders.find((o) => o.id === a.id)?.status, "delivered");
  assert.ok(cur.legs.every((l) => !l.vehicle_id || db().vehicles.find((v) => v.id === l.vehicle_id)?.status === "available"), "trucks freed on delivery");
  await rejects(api.replan({ delivery_id: d.id }), /Loading has started/);
  await rejects(api.reportDelay({ delivery_id: d.id, note: "x" }), /already complete/);

  const inq = await api.createInquiry({ customer_id: site.customer_id, project_id: site.id, factory_id: factory.id, material: "Steel", weight_kg: 20_000, needed_by: null, notes: null });
  assert.ok(inq.estimate && inq.estimate.price_npr > 0);
  await rejects(api.replyInquiry({ id: inq.id, status: "accepted", response_note: null }), /can't be marked/);
  await api.replyInquiry({ id: inq.id, status: "quoted", response_note: "Sent" });
  const { order } = await api.convertInquiry(inq.id);
  await rejects(api.convertInquiry(inq.id), /already an order/);
  await api.deleteOrder(order.id);
  assert.equal(db().inquiries.find((i) => i.id === inq.id)?.status, "accepted");

  await rejects(api.updatePricing({ margin_percent: 101 }), /Margin/);
  await rejects(api.updateCategory({ id: net.categories[0].id, width_m: 0 }), /Width/);
  const before = (await api.planRoute({ from_location_id: factory.location_id!, to_location_id: site.location_id!, cargo_weight_kg: 10_000 })).cost!.final_price_npr;
  const blank = await api.planRoute({ from_location_id: factory.location_id!, to_location_id: site.location_id!, cargo_weight_kg: 10_000, pricing_overrides: { margin_percent: undefined } });
  assert.equal(blank.cost!.final_price_npr, before, "an unset what-if keeps the saved rate");
  await api.updatePricing({ fuel_price_npr: 330 });
  const after = (await api.planRoute({ from_location_id: factory.location_id!, to_location_id: site.location_id!, cargo_weight_kg: 10_000 })).cost!.final_price_npr;
  assert.ok(after > before, "fuel price feeds the quote");

  const shared = await api.sharedLoad(["ord-1001", "ord-1009"]);
  assert.ok(shared.feasible && shared.saving_npr > 0);
  await rejects(api.sharedLoad(["ord-1001", "ord-1001"]), /two different/);

  const cat = (await api.getNetwork()).categories[0];
  await api.updateCategory({ id: cat.id, width_m: 3 });
  const edited = (await api.getNetwork()).categories[0];
  assert.ok(edited !== cat && edited.width_m === 3, "an edit replaces the row so the UI re-renders");

  const netBefore = await api.getNetwork();
  const linked = new Set(netBefore.segments.flatMap((g) => [`${g.from_location_id}|${g.to_location_id}`, `${g.to_location_id}|${g.from_location_id}`]));
  const [p, q] = (() => {
    for (const x of netBefore.locations) for (const y of netBefore.locations) if (x.id !== y.id && !linked.has(`${x.id}|${y.id}`)) return [x, y];
    throw new Error("every pair is already linked");
  })();
  const road = { name: "Test feeder road", highway_ref: null, from_location_id: p.id, to_location_id: q.id, distance_km: 900, road_condition: "caution" as const, passability: "open" as const, max_vehicle_category: "T10" as const, road_width_m: 5, gradient_percent: 8, bridge_max_tonnes: null, hazards: ["Rockfall"], surveyor_notes: null };
  await rejects(api.createSegment({ ...road, to_location_id: p.id }), /two different places/);
  await rejects(api.createSegment({ ...road, distance_km: 0.1 }), /straight line/);
  await rejects(api.createSegment({ ...road, road_width_m: 1 }), /Width/);
  await rejects(api.createSegment({ ...road, name: " " }), /Road name is required/);
  const existing = netBefore.segments[0];
  await rejects(api.createSegment({ ...road, from_location_id: existing.to_location_id, to_location_id: existing.from_location_id }), /already on the network/);
  await rejects(api.createSegment({ ...road, road_condition: "blocked" }), /closed to traffic/);
  const made = await api.createSegment(road);
  const netAfter = await api.getNetwork();
  assert.equal(netAfter.segments.length, netBefore.segments.length + 1);
  assert.ok(netAfter.segments !== netBefore.segments, "a new road replaces the list so the map re-renders");
  assert.equal(made.geometry_source, "approximate");
  await rejects(api.createSegment(road), /already on the network/);

  await rejects(api.updateSegment({ id: made.id, road_condition: "blocked", passability: "open", hazards: [] }), /closed to traffic/);
  const blocked = await api.updateSegment({ id: made.id, road_condition: "blocked", passability: "blocked", hazards: ["Rockfall", "Landslide", "Landslide"] });
  assert.deepEqual(blocked.hazards, ["Rockfall", "Landslide"], "repeat hazards collapse");
  const afterBlock = await api.getNetwork();
  assert.ok(afterBlock.segments !== netAfter.segments && afterBlock.segments.find((g) => g.id === made.id)?.passability === "blocked");
  const reopened = await api.updateSegment({ id: made.id, road_condition: "caution", passability: "open", hazards: ["Rockfall"] });
  assert.equal(reopened.passability, "open");
  await rejects(api.updateSegment({ id: "nope", road_condition: "good", passability: "open", hazards: [] }), /not found|Road/);

  console.log("haul mock: all checks passed");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
