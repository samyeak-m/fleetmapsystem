import {
  SEED_CUSTOMERS,
  SEED_FACTORIES,
  SEED_LOCATIONS,
  SEED_ORDERS,
  SEED_ORDER_ITEMS,
  SEED_PRICING_CONFIG,
  SEED_PROJECTS,
  SEED_ROAD_SEGMENTS,
  SEED_TRANSFER_POINTS,
  SEED_VEHICLES,
  SEED_VEHICLE_CATEGORIES,
} from "./seed-data";
import { planRoute, type RouteNetwork } from "./route-engine";
import { estimateFromPlan } from "./inquiry";
import type {
  Customer,
  Delivery,
  DeliveryEvent,
  DeliveryLeg,
  DeliveryStatus,
  Factory,
  Inquiry,
  MapLocation,
  Order,
  OrderItem,
  PricingConfig,
  Project,
  RoadSegment,
  TransferPoint,
  Vehicle,
  VehicleCategory,
} from "./types";

export interface NetworkStore {
  locations: MapLocation[];
  segments: RoadSegment[];
  transfer_points: TransferPoint[];
  categories: VehicleCategory[];
  factories: Factory[];
  customers: Customer[];
  projects: Project[];
  vehicles: Vehicle[];
  orders: Order[];
  order_items: OrderItem[];
  inquiries: Inquiry[];
  deliveries: Delivery[];
  legs: DeliveryLeg[];
  events: DeliveryEvent[];
  pricing: PricingConfig;
}

const iso = (offsetHours: number) => new Date(Date.now() + offsetHours * 3600_000).toISOString();

const DELIVERY_SEED: { order_id: string; number: string; status: DeliveryStatus; progress: number; current_leg: number | null; hoursAgo: number; note?: string }[] = [
  { order_id: "ord-1001", number: "HR-DLV-5001", status: "in_transit", progress: 46, current_leg: 2, hoursAgo: 52 },
  { order_id: "ord-1004", number: "HR-DLV-5002", status: "at_transfer_point", progress: 28, current_leg: 1, hoursAgo: 26 },
  { order_id: "ord-1002", number: "HR-DLV-5003", status: "pending", progress: 0, current_leg: null, hoursAgo: 4 },
  { order_id: "ord-1006", number: "HR-DLV-5004", status: "delayed", progress: 38, current_leg: 2, hoursAgo: 120, note: "Held at Jiri. A culvert washed out on the Solu corridor." },
  { order_id: "ord-1007", number: "HR-DLV-5005", status: "delivered", progress: 100, current_leg: null, hoursAgo: 240 },
  { order_id: "ord-1008", number: "HR-DLV-5006", status: "delivered", progress: 100, current_leg: null, hoursAgo: 520 },
];

const INQUIRY_SEED = [
  { id: "inq-1", number: "HR-INQ-2001", customer_id: "cus-upper-tamakoshi", project_id: "prj-tamakoshi-lamabagar", factory_id: "fac-birgunj", material: "Cement (OPC 43 grade)", weight_kg: 60000, days_out: 21, status: "new" as const, notes: "Headworks pour scheduled for the end of the month.", age: 5, response: null },
  { id: "inq-2", number: "HR-INQ-2002", customer_id: "cus-arun", project_id: "prj-arun-num", factory_id: "fac-biratnagar", material: "Steel rods (12 mm TMT)", weight_kg: 24000, days_out: 30, status: "quoted" as const, notes: null, age: 40, response: "Indicative price sent. Transfer at Khadichaur confirmed with the yard." },
];

/** Deliveries, legs and timelines come from running the real engine over the seeded network. */
function build(): NetworkStore {
  const network: RouteNetwork = {
    locations: SEED_LOCATIONS,
    segments: SEED_ROAD_SEGMENTS,
    transfer_points: SEED_TRANSFER_POINTS,
    categories: SEED_VEHICLE_CATEGORIES,
  };
  const vehicles = SEED_VEHICLES.map((v) => ({ ...v }));
  const orders = SEED_ORDERS.map((o) => ({ ...o }));
  const deliveries: Delivery[] = [];
  const legs: DeliveryLeg[] = [];
  const events: DeliveryEvent[] = [];
  const used = new Set<string>();

  const planFor = (factoryId: string, projectId: string, kg: number) => {
    const factory = SEED_FACTORIES.find((f) => f.id === factoryId);
    const project = SEED_PROJECTS.find((p) => p.id === projectId);
    if (!factory?.location_id || !project?.location_id) return null;
    return planRoute(
      network,
      { factory_id: factory.id, project_id: project.id, from_location_id: factory.location_id, to_location_id: project.location_id, cargo_weight_kg: kg },
      { pricing: SEED_PRICING_CONFIG },
    );
  };

  DELIVERY_SEED.forEach((seed, index) => {
    const order = orders.find((o) => o.id === seed.order_id);
    const plan = order && planFor(order.factory_id, order.project_id, order.total_weight_kg);
    if (!order || !plan) return;
    const id = `dlv-${index + 1}`;
    const event = (leg: number | null, type: string, description: string, hoursAgo: number, actor = "Operations desk") =>
      events.push({ id: `evt-${id}-${events.length + 1}`, delivery_id: id, leg_sequence: leg, event_type: type, description, actor, latitude: null, longitude: null, created_at: iso(-hoursAgo) });

    let clock = seed.hoursAgo;
    event(null, "order_confirmed", `Order ${order.order_number} confirmed.`, clock + 6);
    if (seed.status !== "pending") event(1, "loading_complete", `Loading complete at ${plan.from_location?.name ?? "the factory"}.`, clock + 1);

    plan.legs.forEach((leg, li) => {
      const transfer = plan.transfers.find((t) => t.after_leg_sequence === leg.sequence);
      const done = seed.status === "delivered" || (seed.current_leg !== null && leg.sequence < seed.current_leg);
      const active = seed.current_leg === leg.sequence;
      const vehicle = vehicles.find((v) => v.category_code === leg.category_code && !used.has(v.id)) ?? null;
      if (vehicle) used.add(vehicle.id);
      legs.push({
        id: `leg-${id}-${leg.sequence}`,
        delivery_id: id,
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
        status: done ? "completed" : active ? (seed.status === "at_transfer_point" ? "arrived" : "in_transit") : "pending",
        started_at: done || active ? iso(-seed.hoursAgo + li * 10) : null,
        completed_at: done ? iso(-seed.hoursAgo + (li + 1) * 10) : null,
      });
      if (vehicle && (done || active)) {
        vehicle.assigned_delivery_id = done ? null : id;
        if (active) vehicle.status = seed.status === "at_transfer_point" ? "at_transfer_point" : "on_route";
      }
      if (!done && !active) return;
      clock -= 6 + li * 2;
      event(leg.sequence, "dispatched", `${leg.category_name} dispatched from ${leg.from_location_name} towards ${leg.to_location_name}.`, Math.max(0.5, clock), vehicle?.driver_name ?? "Driver");
      if (done && transfer) {
        clock -= 4;
        event(leg.sequence, "transfer_arrived", `Reached transfer point ${transfer.transfer_point_name ?? transfer.location_name}.`, Math.max(0.5, clock));
        clock -= 2;
        event(leg.sequence, "cargo_transferred", `Cargo moved from ${transfer.from_category} to ${transfer.to_category} at ${transfer.location_name}.`, Math.max(0.5, clock));
      }
      if (active && seed.status === "at_transfer_point" && transfer) {
        event(leg.sequence, "transfer_arrived", `Arrived at ${transfer.transfer_point_name ?? transfer.location_name}. Awaiting a crane slot.`, 0.8);
      }
    });
    if (seed.status === "delivered") event(null, "delivered", `Delivered to ${plan.to_location?.name ?? "site"}. Receiving signature captured.`, 1);
    if (seed.status === "delayed" && seed.note) event(seed.current_leg, "delayed", seed.note, 2);

    deliveries.push({
      id,
      delivery_number: seed.number,
      order_id: order.id,
      status: seed.status,
      estimated_cost_npr: plan.cost?.cost_subtotal_npr ?? null,
      quoted_price_npr: plan.cost?.final_price_npr ?? null,
      estimated_arrival: iso(seed.status === "delivered" ? -24 : Math.max(4, plan.total_hours * 0.6)),
      progress_percent: seed.progress,
      current_leg_sequence: seed.current_leg,
      route_plan: plan,
      created_at: iso(-seed.hoursAgo - 6),
      updated_at: iso(-1),
    });
  });

  const inquiries: Inquiry[] = INQUIRY_SEED.map((s) => {
    const plan = planFor(s.factory_id, s.project_id, s.weight_kg);
    return {
      id: s.id,
      inquiry_number: s.number,
      customer_id: s.customer_id,
      customer_name: SEED_CUSTOMERS.find((c) => c.id === s.customer_id)?.name ?? s.customer_id,
      project_id: s.project_id,
      project_name: SEED_PROJECTS.find((p) => p.id === s.project_id)?.name ?? null,
      factory_id: s.factory_id,
      factory_name: SEED_FACTORIES.find((f) => f.id === s.factory_id)?.name ?? null,
      material: s.material,
      weight_kg: s.weight_kg,
      needed_by: iso(24 * s.days_out),
      notes: s.notes,
      status: s.status,
      estimate: plan ? estimateFromPlan(plan, null) : null,
      order_id: null,
      response_note: s.response,
      created_at: iso(-s.age),
      updated_at: iso(-s.age),
    };
  });

  return {
    locations: SEED_LOCATIONS.map((l) => ({ ...l })),
    segments: SEED_ROAD_SEGMENTS.map((s) => ({ ...s })),
    transfer_points: SEED_TRANSFER_POINTS.map((t) => ({ ...t })),
    categories: SEED_VEHICLE_CATEGORIES.map((c) => ({ ...c })).sort((a, b) => a.sort_order - b.sort_order),
    factories: SEED_FACTORIES.map((f) => ({ ...f })),
    customers: SEED_CUSTOMERS.map((c) => ({ ...c })),
    projects: SEED_PROJECTS.map((p) => ({ ...p })),
    vehicles,
    orders,
    order_items: SEED_ORDER_ITEMS.map((i) => ({ ...i })),
    inquiries,
    deliveries,
    legs,
    events: events.sort((a, b) => a.created_at.localeCompare(b.created_at)),
    pricing: { ...SEED_PRICING_CONFIG },
  };
}

let store: NetworkStore | null = null;
/** Built on first use so pages that never touch the network don't pay for the seed planning. */
export const db = () => (store ??= build());
