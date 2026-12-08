import { ApiError } from "@/lib/api/http-client";
import { db, type NetworkStore } from "@/lib/network/store";
import { planRoute, type RouteNetwork } from "@/lib/network/route-engine";
import { planSharedLoad } from "@/lib/network/shared-load";
import { estimateFromPlan } from "@/lib/network/inquiry";
import { CATEGORY_CODES, CATEGORY_RANK, CONDITION_ORDER, PASSABILITY_LABEL, syncCategories } from "@/lib/network/constants";
import { haversineKm } from "@/lib/network/geo";
import { CATEGORY_LIMITS, PRICING_LIMITS } from "@/lib/network/limits";
import { LEG_STATUS_LABEL, isLegDone, nextLegStatus } from "@/lib/network/legs";
import type {
  Delivery,
  DeliveryLeg,
  DeliveryLegStatus,
  DeliveryStatus,
  Inquiry,
  Order,
  RoadSegment,
  TransferPoint,
  RoutePlan,
  VehicleCategory,
  VehicleCategoryCode,
} from "@/lib/network/types";
import type {
  ClientBookRow,
  HaulApi,
  HaulDelivery,
  HaulOrder,
  NewCategory,
  NewInquiry,
  NewRoadSegment,
  SegmentStatus,
  NewTransferPoint,
  PlanInput,
  PricingOverrides,
  Replan,
} from "@/lib/api/haul-types";

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function invalid(message: string): never {
  throw new ApiError(422, message, "validation_failed");
}
function missing(what: string): never {
  throw new ApiError(404, `${what} not found.`, "not_found");
}

const text = (v: string | null | undefined, field: string, max = 120) => {
  const t = (v ?? "").trim();
  if (!t) invalid(`${field} is required.`);
  if (t.length > max) invalid(`${field} must be ${max} characters or fewer.`);
  return t;
};
const optionalText = (v: string | null | undefined, field: string, max = 500) => {
  const t = (v ?? "").trim();
  if (t.length > max) invalid(`${field} must be ${max} characters or fewer.`);
  return t || null;
};
const range = (v: unknown, field: string, min: number, max: number) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) invalid(`${field} must be between ${min} and ${max}.`);
  return v;
};
/** A bigger class must carry more than every smaller one, or the planner picks the wrong truck. */
function checkPayloadOrder(all: VehicleCategory[], cat: VehicleCategory) {
  const others = all.filter((c) => c.id !== cat.id);
  const bigger = others.filter((c) => c.wheel_count > cat.wheel_count).sort((a, b) => a.wheel_count - b.wheel_count)[0];
  const smaller = others.filter((c) => c.wheel_count < cat.wheel_count).sort((a, b) => b.wheel_count - a.wheel_count)[0];
  const kg = (n: number) => `${n.toLocaleString("en-US")} kg`;
  if (bigger && cat.max_payload_kg >= bigger.max_payload_kg) invalid(`Payload must be below the ${bigger.name} (${kg(bigger.max_payload_kg)}).`);
  if (smaller && cat.max_payload_kg <= smaller.max_payload_kg) invalid(`Payload must be above the ${smaller.name} (${kg(smaller.max_payload_kg)}).`);
}

const weight = (kg: unknown) => range(kg, "Cargo weight (kg)", 100, 500_000);
const futureDate = (v: string | null | undefined, field: string) => {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) invalid(`${field} must be a valid date.`);
  if (v < new Date().toLocaleDateString("en-CA")) invalid(`${field} can't be in the past.`);
  return v;
};

/** Next free number in a series, so a deleted row never causes a duplicate. */
const nextNumber = (existing: string[], prefix: string, start: number) =>
  `${prefix}-${Math.max(start - 1, ...existing.map((n) => Number(n.split("-").at(-1)) || 0)) + 1}`;

const network = (s: NetworkStore): RouteNetwork => ({
  locations: s.locations,
  segments: s.segments,
  transfer_points: s.transfer_points,
  categories: s.categories,
});

function checkOverrides(o: PricingOverrides | undefined): PricingOverrides {
  const set = Object.entries(o ?? {}).filter(([, v]) => v !== undefined && v !== null);
  for (const [k, v] of set) {
    const [label, min, max] = PRICING_LIMITS[k as keyof PricingOverrides] ?? invalid("Unknown pricing field.");
    range(v, label, min, max);
  }
  return Object.fromEntries(set);
}

function checkChain(s: NetworkStore, input: { forced_transfer_location_ids?: string[]; vehicle_overrides?: Record<string, string> }) {
  for (const id of input.forced_transfer_location_ids ?? []) {
    if (!s.locations.some((l) => l.id === id)) invalid("Choose transfer points from the network.");
  }
  for (const [leg, code] of Object.entries(input.vehicle_overrides ?? {})) {
    if (!/^\d+$/.test(leg) || !CATEGORY_CODES.includes(code as never)) invalid("Truck overrides must name a leg and a truck class.");
  }
}

function plan(s: NetworkStore, input: PlanInput): RoutePlan {
  const { pricing_overrides, ...request } = input;
  if (!s.locations.some((l) => l.id === request.from_location_id)) invalid("Choose where the load starts.");
  if (!s.locations.some((l) => l.id === request.to_location_id)) invalid("Choose where the load is going.");
  if (request.from_location_id === request.to_location_id) invalid("Start and destination must be different places.");
  weight(request.cargo_weight_kg);
  checkChain(s, request);
  return planRoute(network(s), request, { pricing: { ...s.pricing, ...checkOverrides(pricing_overrides) } });
}

function planOrder(s: NetworkStore, order: Order, extra: Pick<PlanInput, "forced_transfer_location_ids" | "vehicle_overrides"> = {}) {
  const factory = s.factories.find((f) => f.id === order.factory_id);
  const project = s.projects.find((p) => p.id === order.project_id);
  if (!factory?.location_id || !project?.location_id) invalid(`${order.order_number} has no mapped factory or site.`);
  return plan(s, {
    factory_id: factory.id,
    project_id: project.id,
    from_location_id: factory.location_id,
    to_location_id: project.location_id,
    cargo_weight_kg: order.total_weight_kg,
    ...extra,
  });
}

function toOrder(s: NetworkStore, o: Order): HaulOrder {
  return {
    ...o,
    items: s.order_items.filter((i) => i.order_id === o.id),
    customer_name: s.customers.find((c) => c.id === o.customer_id)?.name ?? "Unknown client",
    project_name: s.projects.find((p) => p.id === o.project_id)?.name ?? "Unknown site",
    factory_name: s.factories.find((f) => f.id === o.factory_id)?.name ?? "Unknown factory",
    delivery_id: s.deliveries.find((d) => d.order_id === o.id)?.id ?? null,
  };
}

function toDelivery(s: NetworkStore, d: Delivery): HaulDelivery {
  const order = s.orders.find((o) => o.id === d.order_id);
  return {
    ...d,
    legs: s.legs.filter((l) => l.delivery_id === d.id).sort((a, b) => a.sequence_number - b.sequence_number),
    order_number: order?.order_number ?? "Deleted order",
    customer_name: s.customers.find((c) => c.id === order?.customer_id)?.name ?? "Unknown client",
    project_name: s.projects.find((p) => p.id === order?.project_id)?.name ?? "Unknown site",
    total_weight_kg: order?.total_weight_kg ?? 0,
  };
}

const event = (s: NetworkStore, deliveryId: string, leg: number | null, type: string, description: string, actor = "Operations desk") =>
  s.events.push({ id: uid("evt"), delivery_id: deliveryId, leg_sequence: leg, event_type: type, description, actor, latitude: null, longitude: null, created_at: now() });

function openDelivery(s: NetworkStore, order: Order, p: RoutePlan): Delivery {
  const d: Delivery = {
    id: uid("dlv"),
    delivery_number: nextNumber(s.deliveries.map((x) => x.delivery_number), "HR-DLV", 5001),
    order_id: order.id,
    status: "pending",
    estimated_cost_npr: null,
    quoted_price_npr: null,
    estimated_arrival: null,
    progress_percent: 0,
    current_leg_sequence: null,
    route_plan: null,
    created_at: now(),
    updated_at: now(),
  };
  applyPlan(d, p);
  s.deliveries.push(d);
  assignLegs(s, d, p);
  order.status = "assigned";
  event(s, d.id, null, "order_confirmed", `${d.delivery_number} created from ${order.order_number}: ${describePlan(p)}`);
  return d;
}

function sharedPlanFor(s: NetworkStore, orderIds: [string, string]) {
  if (orderIds[0] === orderIds[1]) invalid("Pick two different orders.");
  const parties = orderIds.map((id) => {
    const o = s.orders.find((x) => x.id === id) ?? missing("Order");
    const factory = s.factories.find((f) => f.id === o.factory_id);
    const project = s.projects.find((p) => p.id === o.project_id);
    if (!factory?.location_id || !project?.location_id) invalid(`${o.order_number} has no mapped factory or site.`);
    return {
      order_id: o.id,
      order_number: o.order_number,
      customer_id: o.customer_id,
      customer_name: s.customers.find((c) => c.id === o.customer_id)?.name ?? o.customer_id,
      from_location_id: factory.location_id,
      to_location_id: project.location_id,
      to_location_name: project.name,
      cargo_weight_kg: o.total_weight_kg,
    };
  });
  return planSharedLoad(network(s), [parties[0], parties[1]], { pricing: s.pricing });
}

/** Picks a free truck of the class, preferring one that is idle. */
function assignLegs(s: NetworkStore, delivery: Delivery, p: RoutePlan) {
  const taken = new Set<string>();
  for (const leg of p.legs) {
    const transfer = p.transfers.find((t) => t.after_leg_sequence === leg.sequence);
    const free = s.vehicles.filter((v) => v.category_code === leg.category_code && !taken.has(v.id) && v.status === "available");
    const vehicle = free[0] ?? null;
    if (vehicle) {
      taken.add(vehicle.id);
      vehicle.status = "assigned";
      vehicle.assigned_delivery_id = delivery.id;
    }
    s.legs.push({
      id: uid("leg"),
      delivery_id: delivery.id,
      sequence_number: leg.sequence,
      vehicle_id: vehicle?.id ?? null,
      category_code: leg.category_code,
      start_location_id: leg.from_location_id,
      start_location_name: leg.from_location_name,
      end_location_id: leg.to_location_id,
      end_location_name: leg.to_location_name,
      distance_km: leg.distance_km,
      cargo_weight_kg: leg.cargo_weight_kg,
      trips_required: leg.trips_required,
      estimated_hours: leg.estimated_hours,
      estimated_cost_npr: leg.cost?.total_npr ?? 0,
      is_transfer_end: Boolean(transfer),
      transfer_point_id: transfer?.transfer_point_id ?? null,
      transfer_point_name: transfer?.transfer_point_name ?? transfer?.location_name ?? null,
      status: "pending",
      started_at: null,
      completed_at: null,
    });
  }
}

function releaseLegs(s: NetworkStore, deliveryId: string) {
  for (const leg of s.legs.filter((l) => l.delivery_id === deliveryId)) {
    const v = s.vehicles.find((x) => x.id === leg.vehicle_id);
    if (v && v.assigned_delivery_id === deliveryId) Object.assign(v, { status: "available", assigned_delivery_id: null });
  }
  s.legs = s.legs.filter((l) => l.delivery_id !== deliveryId);
}

const describePlan = (p: RoutePlan) =>
  `${p.legs.length} truck leg(s), ${p.transfers.length} transfer(s), ${p.total_distance_km} km.`;

function applyPlan(d: Delivery, p: RoutePlan) {
  Object.assign(d, {
    estimated_cost_npr: p.cost?.cost_subtotal_npr ?? null,
    quoted_price_npr: p.cost?.final_price_npr ?? null,
    estimated_arrival: new Date(Date.now() + p.total_hours * 3600_000).toISOString(),
    route_plan: p,
    updated_at: now(),
  });
}

const LEG_TO_DELIVERY: Record<DeliveryLegStatus, DeliveryStatus> = {
  pending: "pending",
  loading: "loading",
  in_transit: "in_transit",
  arrived: "at_transfer_point",
  transferred: "transferring",
  completed: "in_transit",
};

function syncDelivery(s: NetworkStore, d: Delivery) {
  const legs = s.legs.filter((l) => l.delivery_id === d.id);
  const done = legs.filter(isLegDone).length;
  const active = legs.find((l) => !isLegDone(l) && l.status !== "pending") ?? null;
  const allDone = legs.length > 0 && done === legs.length;
  d.status = allDone ? "delivered" : active ? LEG_TO_DELIVERY[active.status] : done ? "in_transit" : "pending";
  d.progress_percent = legs.length ? Math.round(((done + (active && active.status !== "loading" ? 0.5 : 0)) / legs.length) * 100) : 0;
  d.current_leg_sequence = active?.sequence_number ?? (allDone ? null : (legs.find((l) => !isLegDone(l))?.sequence_number ?? null));
  d.updated_at = now();
  const order = s.orders.find((o) => o.id === d.order_id);
  if (order && d.status !== "pending") order.status = d.status === "delivered" ? "delivered" : "in_transit";
}

const EVENT_FOR: Record<DeliveryLegStatus, [string, (l: DeliveryLeg) => string]> = {
  pending: ["pending", () => ""],
  loading: ["loading_started", (l) => `Loading started at ${l.start_location_name}.`],
  in_transit: ["dispatched", (l) => `Truck dispatched from ${l.start_location_name} towards ${l.end_location_name}.`],
  arrived: ["arrived", (l) => (l.is_transfer_end ? `Reached transfer point ${l.transfer_point_name ?? l.end_location_name}.` : `Arrived at ${l.end_location_name}.`)],
  transferred: ["cargo_transferred", (l) => `Cargo handed over to the next truck at ${l.end_location_name}.`],
  completed: ["delivered", (l) => `Delivered at ${l.end_location_name}. Receiving signature captured.`],
};

function estimateFor(s: NetworkStore, input: NewInquiry) {
  const lastDone = s.orders
    .filter((o) => o.customer_id === input.customer_id && o.status === "delivered")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const project = s.projects.find((p) => p.id === (input.project_id ?? lastDone?.project_id)) ?? null;
  const factory = s.factories.find((f) => f.id === (input.factory_id ?? lastDone?.factory_id)) ?? null;
  const estimate =
    project?.location_id && factory?.location_id
      ? estimateFromPlan(
          planRoute(
            network(s),
            { factory_id: factory.id, project_id: project.id, from_location_id: factory.location_id, to_location_id: project.location_id, cargo_weight_kg: input.weight_kg },
            { pricing: s.pricing },
          ),
          lastDone?.order_number ?? null,
        )
      : null;
  return { estimate, project, factory };
}

function checkInquiry(s: NetworkStore, input: NewInquiry) {
  if (!s.customers.some((c) => c.id === input.customer_id)) invalid("Choose a client.");
  if (input.project_id && !s.projects.some((p) => p.id === input.project_id && p.customer_id === input.customer_id)) invalid("That site doesn't belong to this client.");
  if (input.factory_id && !s.factories.some((f) => f.id === input.factory_id)) invalid("Choose a source factory.");
  weight(input.weight_kg);
  return {
    material: text(input.material, "Material"),
    needed_by: futureDate(input.needed_by, "Needed by"),
    notes: optionalText(input.notes, "Notes"),
  };
}

function addOrder(s: NetworkStore, o: Omit<Order, "id" | "order_number" | "status" | "created_at">, material: string) {
  const order: Order = {
    ...o,
    id: uid("ord"),
    order_number: nextNumber(s.orders.map((x) => x.order_number), "HR-ORD", 1001),
    status: "pending",
    created_at: now(),
  };
  s.orders.unshift(order);
  s.order_items.push({ id: uid("oit"), order_id: order.id, material_name: material, quantity: Math.round(o.total_weight_kg / 100) / 10, unit: "tonnes", weight_kg: o.total_weight_kg });
  return order;
}

const REPLY_FROM: Record<Inquiry["status"], Inquiry["status"][]> = {
  new: ["quoted", "declined"],
  quoted: ["accepted", "declined"],
  accepted: ["declined"],
  declined: [],
  converted: [],
};

export const haulMock: HaulApi = {
  async getNetwork() {
    await delay(160);
    const s = db();
    return {
      locations: s.locations,
      segments: s.segments,
      transfer_points: s.transfer_points,
      categories: [...s.categories],
      factories: s.factories,
      projects: s.projects,
      customers: s.customers,
    };
  },

  async createSegment(input: NewRoadSegment) {
    await delay();
    const s = db();
    const from = s.locations.find((l) => l.id === input.from_location_id) ?? invalid("Choose where the road starts.");
    const to = s.locations.find((l) => l.id === input.to_location_id) ?? invalid("Choose where the road ends.");
    if (from.id === to.id) invalid("A road must join two different places.");
    if (s.segments.some((g) => (g.from_location_id === from.id && g.to_location_id === to.id) || (g.from_location_id === to.id && g.to_location_id === from.id))) {
      invalid(`A road between ${from.name} and ${to.name} is already on the network. Edit that one instead.`);
    }
    if (!CONDITION_ORDER.includes(input.road_condition)) invalid("Choose the road condition.");
    if (!(input.passability in PASSABILITY_LABEL)) invalid("Choose whether the road is open.");
    if (!CATEGORY_CODES.includes(input.max_vehicle_category)) invalid("Choose the largest truck allowed.");
    if ((input.road_condition === "blocked") !== (input.passability === "blocked")) invalid("A blocked road must be closed to traffic, and a closed road marked blocked.");
    const straight = haversineKm([from.latitude, from.longitude], [to.latitude, to.longitude]);
    const distance = range(input.distance_km, "Length (km)", 0.1, 1000);
    if (distance < straight * 0.95) invalid(`Length can't be shorter than the ${straight.toFixed(1)} km straight line between ${from.name} and ${to.name}.`);
    const hazards = (input.hazards ?? []).map((h) => text(h, "Each hazard", 80));
    if (hazards.length > 10) invalid("List at most 10 hazards.");
    const segment: RoadSegment = {
      id: uid("seg"),
      name: text(input.name, "Road name"),
      highway_ref: optionalText(input.highway_ref, "Highway number", 20),
      from_location_id: from.id,
      to_location_id: to.id,
      start_latitude: from.latitude,
      start_longitude: from.longitude,
      end_latitude: to.latitude,
      end_longitude: to.longitude,
      geometry: [[from.latitude, from.longitude], [to.latitude, to.longitude]],
      geometry_source: "approximate",
      distance_km: distance,
      surface: null,
      road_condition: input.road_condition,
      road_width_m: range(input.road_width_m, "Width (m)", 2, 30),
      max_vehicle_category: input.max_vehicle_category,
      bridge_restriction: null,
      bridge_max_tonnes: input.bridge_max_tonnes == null ? null : range(input.bridge_max_tonnes, "Bridge limit (t)", 1, 200),
      max_axle_load_tonnes: null,
      max_height_m: null,
      gradient_percent: range(input.gradient_percent, "Steepest gradient (%)", 0, 40),
      min_turning_radius_m: null,
      passability: input.passability,
      hazards,
      surveyor_notes: optionalText(input.surveyor_notes, "Notes"),
      last_surveyed_at: now(),
      data_source: "call_center",
      updated_at: now(),
    };
    s.segments = [...s.segments, segment];
    return segment;
  },

  async createTransferPoint(input: NewTransferPoint) {
    await delay();
    const s = db();
    const place = s.locations.find((l) => l.id === input.location_id) ?? invalid("Choose where the yard is.");
    const name = text(input.name, "Yard name");
    if (s.transfer_points.some((t) => t.location_id === place.id)) invalid(`${place.name} already has a transfer yard.`);
    if (s.transfer_points.some((t) => t.name.toLowerCase() === name.toLowerCase())) invalid(`A yard called ${name} already exists.`);
    const cats = CATEGORY_CODES.filter((c) => (input.supported_categories ?? []).includes(c));
    if (cats.length !== new Set(input.supported_categories ?? []).size) invalid("Choose truck sizes from the list.");
    if (cats.length < 2) invalid("A yard must take at least two truck sizes, or no truck change can happen there.");
    const yard: TransferPoint = {
      id: uid("tp"),
      name,
      location_id: place.id,
      latitude: place.latitude,
      longitude: place.longitude,
      supported_categories: cats,
      has_crane: input.has_crane === true,
      yard_area_sqm: input.yard_area_sqm == null ? null : range(input.yard_area_sqm, "Yard area (m²)", 50, 1_000_000),
      operating_hours: optionalText(input.operating_hours, "Hours", 60),
      notes: optionalText(input.notes, "Notes"),
    };
    s.transfer_points = [...s.transfer_points, yard];
    return yard;
  },

  async updateSegment({ id, road_condition, passability, hazards }: SegmentStatus) {
    await delay();
    const s = db();
    const seg = s.segments.find((g) => g.id === id) ?? missing("Road");
    if (!CONDITION_ORDER.includes(road_condition)) invalid("Choose the road condition.");
    if (!(passability in PASSABILITY_LABEL)) invalid("Choose whether the road is open.");
    if ((road_condition === "blocked") !== (passability === "blocked")) invalid("A blocked road must be closed to traffic, and a closed road marked blocked.");
    const list = [...new Set((hazards ?? []).map((h) => text(h, "Each hazard", 80)))];
    if (list.length > 10) invalid("List at most 10 hazards.");
    const next: RoadSegment = { ...seg, road_condition, passability, hazards: list, data_source: "call_center", last_surveyed_at: now(), updated_at: now() };
    s.segments = s.segments.map((g) => (g.id === id ? next : g));
    return next;
  },

  async planRoute(input) {
    await delay(300);
    return plan(db(), input);
  },

  async getPricing() {
    await delay(120);
    return { ...db().pricing };
  },

  async updatePricing(input) {
    await delay();
    const s = db();
    const next = { ...s.pricing };
    for (const [k, v] of Object.entries(input)) {
      const limit = PRICING_LIMITS[k as keyof typeof PRICING_LIMITS] ?? invalid("Unknown pricing field.");
      (next as Record<string, unknown>)[k] = range(v, ...limit);
    }
    s.pricing = { ...next, updated_at: now() };
    return { ...s.pricing };
  },

  async updateCategory({ id, ...input }) {
    await delay();
    const s = db();
    const cat = s.categories.find((c) => c.id === id) ?? missing("Truck class");
    const next = { ...cat };
    for (const [k, v] of Object.entries(input)) {
      if (k === "name") {
        next.name = text(v as string, "Name", 60);
        continue;
      }
      const limit = CATEGORY_LIMITS[k as keyof VehicleCategory] ?? invalid("Unknown truck limit.");
      (next as Record<string, unknown>)[k] = range(v, ...limit);
    }
    checkPayloadOrder(s.categories, next);
    s.categories = s.categories.map((c) => (c.id === id ? next : c));
    return { ...next };
  },

  async createCategory(input: NewCategory) {
    await delay();
    const s = db();
    const name = text(input.name, "Name", 60);
    const wheels = range(input.wheel_count, "Wheel count", 3, 40);
    if (!Number.isInteger(wheels)) invalid("Wheel count must be a whole number.");
    const code: VehicleCategoryCode = `T${wheels}`;
    if (s.categories.some((c) => c.code === code)) invalid(`A ${wheels}-wheel class already exists.`);
    if (s.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) invalid(`A class called ${name} already exists.`);
    const cat = { id: uid("vc"), code, name, wheel_count: wheels, sort_order: 0 } as VehicleCategory;
    for (const [k, limit] of Object.entries(CATEGORY_LIMITS)) (cat as unknown as Record<string, number>)[k] = range(input[k as keyof NewCategory], ...limit);
    checkPayloadOrder(s.categories, cat);
    s.categories = [...s.categories, cat].sort((a, b) => b.wheel_count - a.wheel_count).map((c, i) => ({ ...c, sort_order: i + 1 }));
    syncCategories(s.categories);
    const wheelsOf = (c: VehicleCategoryCode) => s.categories.find((x) => x.code === c)?.wheel_count ?? 0;
    s.transfer_points = s.transfer_points.map((t) =>
      t.supported_categories.some((c) => wheelsOf(c) > wheels) && t.supported_categories.some((c) => wheelsOf(c) < wheels)
        ? { ...t, supported_categories: [...t.supported_categories, code].sort((a, b) => CATEGORY_RANK[b] - CATEGORY_RANK[a]) }
        : t,
    );
    return { ...s.categories.find((c) => c.id === cat.id)! };
  },

  async listInquiries() {
    await delay(160);
    return [...db().inquiries].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async createInquiry(input) {
    await delay();
    const s = db();
    const clean = checkInquiry(s, input);
    const { estimate, project, factory } = estimateFor(s, input);
    const row: Inquiry = {
      id: uid("inq"),
      inquiry_number: nextNumber(s.inquiries.map((i) => i.inquiry_number), "HR-INQ", 2001),
      customer_id: input.customer_id,
      customer_name: s.customers.find((c) => c.id === input.customer_id)!.name,
      project_id: project?.id ?? null,
      project_name: project?.name ?? null,
      factory_id: factory?.id ?? null,
      factory_name: factory?.name ?? null,
      material: clean.material,
      weight_kg: input.weight_kg,
      needed_by: clean.needed_by,
      notes: clean.notes,
      status: "new",
      estimate,
      order_id: null,
      response_note: null,
      created_at: now(),
      updated_at: now(),
    };
    s.inquiries.unshift(row);
    return row;
  },

  async replyInquiry({ id, status, response_note }) {
    await delay();
    const s = db();
    const row = s.inquiries.find((i) => i.id === id) ?? missing("Inquiry");
    if (!REPLY_FROM[row.status].includes(status)) invalid(`A ${row.status} inquiry can't be marked ${status}.`);
    Object.assign(row, { status, response_note: optionalText(response_note, "Reply note"), updated_at: now() });
    return { ...row };
  },

  async convertInquiry(id) {
    await delay();
    const s = db();
    const inquiry = s.inquiries.find((i) => i.id === id) ?? missing("Inquiry");
    if (inquiry.order_id) invalid("This inquiry is already an order.");
    if (inquiry.status === "declined") invalid("A declined inquiry can't become an order.");
    if (!inquiry.project_id || !inquiry.factory_id) invalid("Add a site and a source factory before converting.");
    const order = addOrder(
      s,
      {
        customer_id: inquiry.customer_id,
        project_id: inquiry.project_id,
        factory_id: inquiry.factory_id,
        priority: "standard",
        expected_delivery_date: inquiry.needed_by?.slice(0, 10) ?? null,
        total_weight_kg: inquiry.weight_kg,
        notes: `From inquiry ${inquiry.inquiry_number}.${inquiry.notes ? ` ${inquiry.notes}` : ""}`,
      },
      inquiry.material,
    );
    Object.assign(inquiry, { status: "converted", order_id: order.id, updated_at: now() });
    return { inquiry: { ...inquiry }, order };
  },

  async listOrders() {
    await delay(160);
    const s = db();
    return s.orders.map((o) => toOrder(s, o));
  },

  async createOrder(input) {
    await delay();
    const s = db();
    if (!s.customers.some((c) => c.id === input.customer_id)) invalid("Choose a client.");
    if (!s.projects.some((p) => p.id === input.project_id && p.customer_id === input.customer_id)) invalid("Choose one of this client's sites.");
    if (!s.factories.some((f) => f.id === input.factory_id)) invalid("Choose a source factory.");
    if (!["standard", "high", "critical"].includes(input.priority)) invalid("Choose a priority.");
    const order = addOrder(
      s,
      {
        customer_id: input.customer_id,
        project_id: input.project_id,
        factory_id: input.factory_id,
        priority: input.priority,
        expected_delivery_date: futureDate(input.expected_delivery_date, "Needed by"),
        total_weight_kg: weight(input.weight_kg),
        notes: optionalText(input.notes, "Notes"),
      },
      text(input.material, "Material"),
    );
    return toOrder(s, order);
  },

  async deleteOrder(id) {
    await delay();
    const s = db();
    const order = s.orders.find((o) => o.id === id) ?? missing("Order");
    if (s.deliveries.some((d) => d.order_id === id)) invalid(`${order.order_number} has a delivery on record, so it can't be deleted.`);
    s.orders = s.orders.filter((o) => o.id !== id);
    s.order_items = s.order_items.filter((i) => i.order_id !== id);
    for (const inq of s.inquiries.filter((i) => i.order_id === id)) Object.assign(inq, { order_id: null, status: "accepted", updated_at: now() });
    return { id };
  },

  async listClients() {
    await delay(180);
    const s = db();
    return [...s.customers]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((customer): ClientBookRow => {
        const orders = s.orders.filter((o) => o.customer_id === customer.id);
        const ids = new Set(orders.map((o) => o.id));
        const deliveries = s.deliveries.filter((d) => ids.has(d.order_id));
        const open = deliveries.filter((d) => d.status !== "delivered");
        const kg = (list: Delivery[]) => list.reduce((t, d) => t + (orders.find((o) => o.id === d.order_id)?.total_weight_kg ?? 0), 0);
        return {
          customer,
          projects: s.projects.filter((p) => p.customer_id === customer.id),
          order_count: orders.length,
          open_order_count: orders.filter((o) => o.status !== "delivered").length,
          delivery_count: deliveries.length,
          active_delivery_count: open.length,
          tonnes_ordered: Math.round(orders.reduce((t, o) => t + o.total_weight_kg, 0) / 100) / 10,
          tonnes_in_transit: Math.round(kg(open) / 100) / 10,
          billed_npr: Math.round(deliveries.reduce((t, d) => t + (d.quoted_price_npr ?? d.estimated_cost_npr ?? 0), 0)),
          open_inquiry_count: s.inquiries.filter((i) => i.customer_id === customer.id && (i.status === "new" || i.status === "quoted")).length,
          last_order_at: orders.map((o) => o.created_at).sort().at(-1) ?? null,
        };
      });
  },

  async listDeliveries() {
    await delay(180);
    const s = db();
    return [...s.deliveries].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((d) => toDelivery(s, d));
  },

  async getDelivery(id) {
    await delay(140);
    const s = db();
    const d = s.deliveries.find((x) => x.id === id);
    if (!d) return null;
    const row = toDelivery(s, d);
    return {
      ...row,
      events: s.events.filter((e) => e.delivery_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
      vehicles: Object.fromEntries(
        row.legs.flatMap((l) => {
          const v = s.vehicles.find((x) => x.id === l.vehicle_id);
          return v ? [[v.id, { registration_number: v.registration_number, driver_name: v.driver_name }]] : [];
        }),
      ),
    };
  },

  async createDelivery({ order_id, ...extra }) {
    await delay(360);
    const s = db();
    const order = s.orders.find((o) => o.id === order_id) ?? missing("Order");
    if (s.deliveries.some((d) => d.order_id === order_id)) invalid(`${order.order_number} already has a delivery.`);
    const p = planOrder(s, order, extra);
    if (!p.feasible) invalid(`No truck chain can make this run. ${p.blockers[0] ?? ""}`.trim());
    return toDelivery(s, openDelivery(s, order, p));
  },

  async bookSharedLoad(orderIds) {
    await delay(400);
    const s = db();
    const r = sharedPlanFor(s, orderIds);
    if (!r.feasible || r.saving_npr <= 0) invalid("This pair isn't worth sharing, so it can't be booked as a shared load.");
    const orders = orderIds.map((id) => s.orders.find((o) => o.id === id) ?? missing("Order"));
    for (const o of orders) if (s.deliveries.some((d) => d.order_id === o.id)) invalid(`${o.order_number} already has a delivery.`);
    const split = r.split_location_id;
    const plans = orders.map((o) => {
      const site = s.projects.find((p) => p.id === o.project_id)?.location_id;
      const p = planOrder(s, o, { forced_transfer_location_ids: split && split !== site ? [split] : [] });
      if (!p.feasible) invalid(`${o.order_number} can't be routed through ${r.split_location_name}. ${p.blockers[0] ?? ""}`.trim());
      return p;
    });
    const made = orders.map((o, i) => openDelivery(s, o, plans[i]));
    const [a, b] = made;
    const legsOf = (d: Delivery) => s.legs.filter((l) => l.delivery_id === d.id).sort((x, y) => x.sequence_number - y.sequence_number);
    const sharedLegs = (d: Delivery) => {
      const legs = legsOf(d);
      const end = legs.findIndex((l) => l.end_location_id === split);
      return end < 0 ? [] : legs.slice(0, end + 1);
    };
    const shareA = sharedLegs(a);
    sharedLegs(b).forEach((leg, i) => {
      const lead = shareA[i];
      if (!lead?.vehicle_id || lead.category_code !== leg.category_code || leg.vehicle_id === lead.vehicle_id) return;
      const own = s.vehicles.find((v) => v.id === leg.vehicle_id);
      if (own) Object.assign(own, { status: "available", assigned_delivery_id: null });
      leg.vehicle_id = lead.vehicle_id;
    });
    made.forEach((d, i) => {
      const share = r.shares.find((x) => x.order_number === orders[i].order_number);
      if (share) d.quoted_price_npr = share.total_npr;
      const other = made[1 - i];
      event(s, d.id, null, "shared_load", `Shares trucks with ${other.delivery_number} (${orders[1 - i].order_number}) as far as ${r.split_location_name}. Billed ${share ? share.weight_share_percent : 50}% of the shared stretch.`);
    });
    return made.map((d) => toDelivery(s, d));
  },

  async advanceLeg({ delivery_id, leg_sequence, leg_status }) {
    await delay();
    const s = db();
    const d = s.deliveries.find((x) => x.id === delivery_id) ?? missing("Delivery");
    const legs = s.legs.filter((l) => l.delivery_id === delivery_id);
    const leg = legs.find((l) => l.sequence_number === leg_sequence) ?? missing(`Leg ${leg_sequence}`);
    if (nextLegStatus(leg) !== leg_status) invalid(`Leg ${leg_sequence} is ${LEG_STATUS_LABEL[leg.status].toLowerCase()}, so it can't be marked ${LEG_STATUS_LABEL[leg_status].toLowerCase()}.`);
    if (legs.some((l) => l.sequence_number < leg_sequence && !isLegDone(l))) invalid(`Finish leg ${leg_sequence - 1} before starting leg ${leg_sequence}.`);
    leg.status = leg_status;
    if (leg_status === "loading" && !leg.started_at) leg.started_at = now();
    if (isLegDone(leg)) leg.completed_at = now();
    const v = s.vehicles.find((x) => x.id === leg.vehicle_id);
    if (v) {
      v.status = leg_status === "in_transit" ? "on_route" : leg_status === "arrived" ? "at_transfer_point" : isLegDone(leg) ? "available" : "assigned";
      v.assigned_delivery_id = isLegDone(leg) ? null : delivery_id;
    }
    const [type, describe] = EVENT_FOR[leg_status];
    event(s, d.id, leg_sequence, type, describe(leg), v?.driver_name ?? "Operations desk");
    syncDelivery(s, d);
    return toDelivery(s, d);
  },

  async reportDelay({ delivery_id, note }) {
    await delay();
    const s = db();
    const d = s.deliveries.find((x) => x.id === delivery_id) ?? missing("Delivery");
    if (d.status === "delivered") invalid("This delivery is already complete.");
    const clean = text(note, "Reason for the delay", 300);
    d.status = "delayed";
    d.updated_at = now();
    const order = s.orders.find((o) => o.id === d.order_id);
    if (order) order.status = "delayed";
    event(s, d.id, d.current_leg_sequence, "delayed", clean);
    return toDelivery(s, d);
  },

  async replan({ delivery_id, ...extra }: Replan) {
    await delay(360);
    const s = db();
    const d = s.deliveries.find((x) => x.id === delivery_id) ?? missing("Delivery");
    const order = s.orders.find((o) => o.id === d.order_id) ?? missing("Order");
    // ponytail: replans the whole chain from the factory, so only before any leg starts. Mid-route replans need the current yard as the new origin.
    if (s.legs.some((l) => l.delivery_id === d.id && l.status !== "pending")) invalid("Loading has started, so this delivery can't be re-planned.");
    const p = planOrder(s, order, extra);
    if (!p.feasible) invalid(`That chain can't make the run. ${p.blockers[0] ?? ""}`.trim());
    releaseLegs(s, d.id);
    applyPlan(d, p);
    assignLegs(s, d, p);
    Object.assign(d, { status: "pending", progress_percent: 0, current_leg_sequence: null });
    event(s, d.id, null, "replanned", `Re-planned: ${describePlan(p)}`);
    return toDelivery(s, d);
  },

  async sharedLoad(orderIds) {
    await delay(320);
    return sharedPlanFor(db(), orderIds);
  },
};
