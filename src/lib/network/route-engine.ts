import {
  BASE_SPEED_KPH,
  CATEGORY_RANK,
  CATEGORY_SHORT_LABEL,
  LOADING_HOURS,
  TRANSFER_HANDLING_HOURS,
} from './constants';
import { computeCost } from './pricing-engine';
import type {
  CompatibilityFailure,
  MapLocation,
  PricingConfig,
  RoadCondition,
  RoadSegment,
  RouteLeg,
  RoutePlan,
  RoutePlanRequest,
  RouteStep,
  RouteTransfer,
  SegmentCompatibility,
  TransferPoint,
  VehicleCategory,
  VehicleCategoryCode,
} from './types';

export interface RouteNetwork {
  locations: MapLocation[];
  segments: RoadSegment[];
  transfer_points: TransferPoint[];
  categories: VehicleCategory[];
}

/** How many loaded runs we tolerate before calling a category impractical. */
const MAX_TRIPS = 20;

const CONDITION_PENALTY: Record<RoadCondition, number> = {
  good: 1,
  caution: 1.2,
  difficult: 1.75,
  blocked: 1,
};

export function tripsRequired(cargoKg: number, category: VehicleCategory): number {
  if (cargoKg <= 0) return 1;
  return Math.max(1, Math.ceil(cargoKg / category.max_payload_kg));
}

/**
 * The truck-compatibility engine. Decides whether one vehicle category may run
 * one road segment, and says exactly which rule stopped it.
 */
export function checkCompatibility(
  category: VehicleCategory,
  segment: RoadSegment,
  cargoKg: number,
): SegmentCompatibility {
  const failures: CompatibilityFailure[] = [];
  const trips = tripsRequired(cargoKg, category);

  if (segment.passability === 'blocked') {
    failures.push({
      rule: 'passability',
      message: `${segment.name} is reported blocked - no vehicle can pass.`,
    });
  }

  if (CATEGORY_RANK[category.code] > CATEGORY_RANK[segment.max_vehicle_category]) {
    failures.push({
      rule: 'category_cap',
      message: `Segment is restricted to ${CATEGORY_SHORT_LABEL[segment.max_vehicle_category]} trucks and smaller.`,
    });
  }

  const neededWidth = category.width_m + category.required_clearance_m;
  if (segment.road_width_m < neededWidth) {
    failures.push({
      rule: 'road_width',
      message: `Carriageway ${segment.road_width_m.toFixed(1)} m is narrower than the ${neededWidth.toFixed(1)} m needed by a ${category.width_m.toFixed(1)} m wide vehicle.`,
    });
  }

  const payloadPerTrip = Math.min(cargoKg, category.max_payload_kg) / 1000;
  const grossTonnes = category.tare_tonnes + payloadPerTrip;
  if (segment.bridge_max_tonnes !== null && grossTonnes > segment.bridge_max_tonnes) {
    failures.push({
      rule: 'bridge_weight',
      message: `Bridge limit ${segment.bridge_max_tonnes} t is below the ${grossTonnes.toFixed(1)} t laden weight${segment.bridge_restriction ? ` (${segment.bridge_restriction})` : ''}.`,
    });
  }

  if (segment.max_axle_load_tonnes !== null && category.axle_load_tonnes > segment.max_axle_load_tonnes) {
    failures.push({
      rule: 'axle_load',
      message: `Axle load ${category.axle_load_tonnes} t exceeds the ${segment.max_axle_load_tonnes} t limit on this segment.`,
    });
  }

  if (segment.max_height_m !== null && category.height_m > segment.max_height_m) {
    failures.push({
      rule: 'height',
      message: `Vehicle height ${category.height_m} m exceeds the ${segment.max_height_m} m clearance.`,
    });
  }

  if (segment.gradient_percent > category.max_gradient_percent) {
    failures.push({
      rule: 'gradient',
      message: `Gradient ${segment.gradient_percent}% is steeper than the ${category.max_gradient_percent}% this category can climb loaded.`,
    });
  }

  if (
    segment.min_turning_radius_m !== null &&
    category.turning_radius_m > segment.min_turning_radius_m
  ) {
    failures.push({
      rule: 'turning_radius',
      message: `Turning radius ${category.turning_radius_m} m will not clear a ${segment.min_turning_radius_m} m hairpin.`,
    });
  }

  if (trips > MAX_TRIPS) {
    failures.push({
      rule: 'payload',
      message: `${trips} loaded runs would be needed at ${(category.max_payload_kg / 1000).toFixed(1)} t per trip.`,
    });
  }

  return {
    segment_id: segment.id,
    category_code: category.code,
    compatible: failures.length === 0,
    failures,
    trips_required: trips,
  };
}

function orderedCategories(categories: VehicleCategory[]): VehicleCategory[] {
  return [...categories].sort((a, b) => CATEGORY_RANK[b.code] - CATEGORY_RANK[a.code]);
}

/** Largest category able to run every one of the given segments. */
function largestFor(
  categories: VehicleCategory[],
  segments: RoadSegment[],
  cargoKg: number,
): VehicleCategory | null {
  for (const cat of orderedCategories(categories)) {
    if (segments.every((s) => checkCompatibility(cat, s, cargoKg).compatible)) return cat;
  }
  return null;
}

/* ------------------------------- pathfinding ------------------------------ */

interface Edge {
  segment: RoadSegment;
  to: string;
  reversed: boolean;
  weight: number;
}

function buildGraph(network: RouteNetwork, cargoKg: number): Map<string, Edge[]> {
  const graph = new Map<string, Edge[]>();
  const ordered = orderedCategories(network.categories);
  const smallest = ordered.at(-1);
  const largest = ordered.at(0);

  const push = (from: string, edge: Edge) => {
    const list = graph.get(from);
    if (list) list.push(edge);
    else graph.set(from, [edge]);
  };

  network.segments.forEach((segment) => {
    if (segment.passability === 'blocked') return;
    // Penalise segments nothing in the fleet can run, so an open detour wins.
    const impassable = smallest
      ? !checkCompatibility(smallest, segment, cargoKg).compatible
      : false;
    // Mild preference for corridors the heavy fleet can actually use, so the
    // planner does not send a trailer down a hairpin road just because it is
    // shorter.
    const heavyBlocked = largest
      ? !checkCompatibility(largest, segment, cargoKg).compatible
      : false;
    const weight =
      segment.distance_km *
      CONDITION_PENALTY[segment.road_condition] *
      (impassable ? 60 : 1) *
      (heavyBlocked ? 1.8 : 1);
    push(segment.from_location_id, { segment, to: segment.to_location_id, reversed: false, weight });
    push(segment.to_location_id, { segment, to: segment.from_location_id, reversed: true, weight });
  });

  return graph;
}

/** Dijkstra over the road network. Returns the traversed segments in order. */
export function findPath(
  network: RouteNetwork,
  fromLocationId: string,
  toLocationId: string,
  cargoKg: number,
): RouteStep[] | null {
  if (fromLocationId === toLocationId) return [];
  const graph = buildGraph(network, cargoKg);
  const dist = new Map<string, number>([[fromLocationId, 0]]);
  const prev = new Map<string, { node: string; edge: Edge }>();
  const visited = new Set<string>();
  const queue = new Set<string>([fromLocationId]);

  while (queue.size > 0) {
    let current: string | null = null;
    let best = Number.POSITIVE_INFINITY;
    queue.forEach((node) => {
      const d = dist.get(node) ?? Number.POSITIVE_INFINITY;
      if (d < best) {
        best = d;
        current = node;
      }
    });
    if (current === null) break;
    queue.delete(current);
    if (current === toLocationId) break;
    visited.add(current);

    for (const edge of graph.get(current) ?? []) {
      if (visited.has(edge.to)) continue;
      const next = best + edge.weight;
      if (next < (dist.get(edge.to) ?? Number.POSITIVE_INFINITY)) {
        dist.set(edge.to, next);
        prev.set(edge.to, { node: current, edge });
        queue.add(edge.to);
      }
    }
  }

  if (!prev.has(toLocationId)) return null;

  const steps: RouteStep[] = [];
  let cursor = toLocationId;
  while (cursor !== fromLocationId) {
    const hop = prev.get(cursor);
    if (!hop) return null;
    steps.unshift({
      segment: hop.edge.segment,
      from_location_id: hop.node,
      to_location_id: cursor,
      reversed: hop.edge.reversed,
    });
    cursor = hop.node;
  }
  return steps;
}

/* ------------------------- transfer point selection ---------------------- */

function findTransferPoint(
  network: RouteNetwork,
  locationId: string,
  from: VehicleCategoryCode,
  to: VehicleCategoryCode,
): TransferPoint | null {
  return (
    network.transfer_points.find(
      (tp) =>
        tp.location_id === locationId &&
        tp.supported_categories.includes(from) &&
        tp.supported_categories.includes(to),
    ) ?? null
  );
}

interface EngineSplit {
  /** Index into the node list (1 .. steps.length - 1). */
  node_index: number;
  reason: string;
  needs_manual_review: boolean;
}

/** The truck the engine chose, starting at this segment index. */
interface EngineAssignment {
  start: number;
  code: VehicleCategoryCode;
}

/**
 * Walks the route with the largest usable truck and, the moment a segment
 * rejects it, steps BACK to the last location that can actually handle a
 * cargo transfer. Splits are never spaced by distance.
 */
function computeSplits(
  network: RouteNetwork,
  steps: RouteStep[],
  cargoKg: number,
): { splits: EngineSplit[]; assignments: EngineAssignment[]; blockers: string[] } {
  const splits: EngineSplit[] = [];
  const assignments: EngineAssignment[] = [];
  const blockers: string[] = [];
  const nodes = [steps[0].from_location_id, ...steps.map((s) => s.to_location_id)];
  const nameOf = (id: string) =>
    network.locations.find((l) => l.id === id)?.name ?? id;

  let i = 0;
  let pending: VehicleCategory | null = null;
  let guard = 0;

  while (i < steps.length && guard < 200) {
    guard += 1;
    const current: VehicleCategory | null =
      pending ?? largestFor(network.categories, [steps[i].segment], cargoKg);
    pending = null;
    if (!current) {
      blockers.push(
        `No vehicle category in the fleet can run ${steps[i].segment.name}: ${describeBlock(network, steps[i].segment, cargoKg)}`,
      );
      break;
    }
    assignments.push({ start: i, code: current.code });

    let j = i + 1;
    while (j < steps.length && checkCompatibility(current, steps[j].segment, cargoKg).compatible) {
      j += 1;
    }
    if (j >= steps.length) break;

    const blocking = steps[j].segment;
    if (!largestFor(network.categories, [blocking], cargoKg)) {
      blockers.push(
        `No vehicle category in the fleet can run ${blocking.name}: ${describeBlock(network, blocking, cargoKg)}`,
      );
      break;
    }

    const failure = checkCompatibility(current, blocking, cargoKg).failures[0];
    const why = failure ? failure.message : 'Vehicle restriction ahead.';

    // Walk BACK from the restriction to the last location that can really
    // handle a handover: a yard that takes the truck we are running and can
    // load a smaller one that is able to continue from that same spot. The
    // split is therefore never spaced by distance - it lands on the last
    // practical site before the restriction.
    let chosen = -1;
    let yard: TransferPoint | null = null;
    let nextCat: VehicleCategory | null = null;

    for (let n = j; n > i; n -= 1) {
      const yards = network.transfer_points.filter(
        (tp) => tp.location_id === nodes[n] && tp.supported_categories.includes(current.code),
      );
      if (yards.length === 0) continue;
      const leaving = steps[n].segment;
      const candidate: VehicleCategory | undefined = orderedCategories(network.categories).find(
        (cat) =>
          CATEGORY_RANK[cat.code] < CATEGORY_RANK[current.code] &&
          yards.some((tp) => tp.supported_categories.includes(cat.code)) &&
          checkCompatibility(cat, leaving, cargoKg).compatible,
      );
      if (candidate) {
        chosen = n;
        nextCat = candidate;
        yard = yards.find((tp) => tp.supported_categories.includes(candidate.code)) ?? yards[0];
        break;
      }
    }

    if (chosen === -1) {
      // Nothing suitable in the dataset: flag it instead of inventing a site.
      nextCat = largestFor(network.categories, [blocking], cargoKg);
      splits.push({
        node_index: j,
        reason: `${why} No cargo transfer facility is recorded between ${nameOf(nodes[i])} and ${nameOf(nodes[j])} - operations must select a site manually.`,
        needs_manual_review: true,
      });
      chosen = j;
    } else {
      const atBoundary = chosen === j;
      splits.push({
        node_index: chosen,
        reason: `${why} ${yard?.name} is the last suitable transfer site${atBoundary ? '' : ` before ${nameOf(nodes[j])}`} on this corridor.`,
        needs_manual_review: false,
      });
    }

    if (!nextCat) break;
    pending = nextCat;
    i = chosen;
  }

  return { splits, assignments, blockers };
}

function describeBlock(network: RouteNetwork, segment: RoadSegment, cargoKg: number): string {
  const smallest = orderedCategories(network.categories).at(-1);
  if (!smallest) return 'no vehicle categories configured';
  return checkCompatibility(smallest, segment, cargoKg)
    .failures.map((f) => f.message)
    .join(' ');
}

/* --------------------------------- planner ------------------------------- */

function legHours(
  steps: RouteStep[],
  category: VehicleCategory,
  trips: number,
): number {
  const driving = steps.reduce((sum, step) => {
    const speed = BASE_SPEED_KPH[step.segment.road_condition] * category.speed_factor;
    return sum + (speed > 0 ? step.segment.distance_km / speed : 0);
  }, 0);
  // Extra trips mean an empty return run as well.
  return driving * Math.max(1, 2 * trips - 1);
}

function worstCondition(steps: RouteStep[]): RoadCondition {
  const order: RoadCondition[] = ['good', 'caution', 'difficult', 'blocked'];
  return steps.reduce<RoadCondition>((worst, s) => {
    return order.indexOf(s.segment.road_condition) > order.indexOf(worst)
      ? s.segment.road_condition
      : worst;
  }, 'good');
}

export interface PlanOptions {
  pricing: PricingConfig;
  /** Passed to the cost engine; see CostInput.endpoints. Defaults to both. */
  endpoints?: { loading?: boolean; unloading?: boolean };
}

/**
 * Full route intelligence pass: path -> compatibility -> transfer points ->
 * truck sequence -> cost. Operator overrides are merged in before costing so
 * every manual adjustment recalculates the chain and the price.
 */
export function planRoute(
  network: RouteNetwork,
  request: RoutePlanRequest,
  options: PlanOptions,
): RoutePlan {
  const cargoKg = Math.max(0, request.cargo_weight_kg);
  const fromLocation = network.locations.find((l) => l.id === request.from_location_id) ?? null;
  const toLocation = network.locations.find((l) => l.id === request.to_location_id) ?? null;
  const base: RoutePlan = {
    request,
    feasible: false,
    blockers: [],
    needs_manual_review: false,
    review_reasons: [],
    from_location: fromLocation,
    to_location: toLocation,
    steps: [],
    legs: [],
    transfers: [],
    total_distance_km: 0,
    total_hours: 0,
    cargo_weight_kg: cargoKg,
    compatibility: [],
    cost: null,
    uses_demo_road_data: true,
    generated_at: new Date().toISOString(),
  };

  if (!fromLocation || !toLocation) {
    return { ...base, blockers: ['Source or destination location is not on the road network.'] };
  }

  const steps = findPath(network, request.from_location_id, request.to_location_id, cargoKg);
  if (!steps || steps.length === 0) {
    return {
      ...base,
      blockers: [
        `No open road path from ${fromLocation.name} to ${toLocation.name}. Every known corridor is blocked or missing from the road network.`,
      ],
    };
  }

  const nodes = [steps[0].from_location_id, ...steps.map((s) => s.to_location_id)];
  const nameOf = (id: string) => network.locations.find((l) => l.id === id)?.name ?? id;
  const latLngOf = (id: string): [number, number] => {
    const loc = network.locations.find((l) => l.id === id);
    return loc ? [loc.latitude, loc.longitude] : [0, 0];
  };

  const compatibility: SegmentCompatibility[] = [];
  steps.forEach((step) => {
    network.categories.forEach((cat) => {
      compatibility.push(checkCompatibility(cat, step.segment, cargoKg));
    });
  });

  const { splits, assignments, blockers } = computeSplits(network, steps, cargoKg);

  /** The category the engine settled on for the stretch containing a segment. */
  const engineCodeAt = (segmentIndex: number): VehicleCategoryCode | null => {
    let code: VehicleCategoryCode | null = null;
    assignments.forEach((a) => {
      if (a.start <= segmentIndex) code = a.code;
    });
    return code;
  };

  // Merge operator-forced transfer nodes with the engine's own split points.
  const forced = new Set<number>();
  (request.forced_transfer_location_ids ?? []).forEach((locId) => {
    const idx = nodes.findIndex((n, i) => n === locId && i > 0 && i < nodes.length);
    if (idx > 0 && idx < nodes.length - 1) forced.add(idx);
  });

  const splitMap = new Map<number, EngineSplit>();
  splits.forEach((s) => {
    if (s.node_index > 0 && s.node_index < nodes.length - 1) splitMap.set(s.node_index, s);
  });
  const boundaries = Array.from(new Set<number>([...splitMap.keys(), ...forced])).sort(
    (a, b) => a - b,
  );

  const edges = [0, ...boundaries, steps.length];
  const legs: RouteLeg[] = [];
  const reviewReasons: string[] = [];

  for (let k = 0; k < edges.length - 1; k += 1) {
    const start = edges[k];
    const end = edges[k + 1];
    if (end <= start) continue;
    const legSteps = steps.slice(start, end);
    const sequence = legs.length + 1;
    const overrideCode = request.vehicle_overrides?.[String(sequence)];
    // Keep the engine decision for this stretch when it still fits; a bigger
    // truck here would make the transfer that created the leg pointless.
    const plannedCode = engineCodeAt(start);
    const planned = plannedCode
      ? network.categories.find((c) => c.code === plannedCode) ?? null
      : null;
    const plannedFits =
      planned !== null &&
      legSteps.every((s) => checkCompatibility(planned, s.segment, cargoKg).compatible);
    const engineCat = plannedFits
      ? planned
      : largestFor(
          network.categories,
          legSteps.map((s) => s.segment),
          cargoKg,
        );
    const overrideCat = overrideCode
      ? network.categories.find((c) => c.code === overrideCode) ?? null
      : null;
    const fallback =
      engineCat ?? orderedCategories(network.categories).at(-1) ?? network.categories[0];
    const category = overrideCat ?? fallback;
    if (!category) break;

    const warnings: string[] = [];
    legSteps.forEach((s) => {
      const result = checkCompatibility(category, s.segment, cargoKg);
      if (!result.compatible) {
        result.failures.forEach((f) =>
          warnings.push(`${s.segment.name}: ${f.message}`),
        );
      }
    });

    const trips = tripsRequired(cargoKg, category);
    const conditions: Record<RoadCondition, number> = {
      good: 0,
      caution: 0,
      difficult: 0,
      blocked: 0,
    };
    legSteps.forEach((s) => {
      conditions[s.segment.road_condition] += s.segment.distance_km;
    });

    legs.push({
      sequence,
      category_code: category.code,
      category_name: category.name,
      from_location_id: nodes[start],
      from_location_name: nameOf(nodes[start]),
      to_location_id: nodes[end],
      to_location_name: nameOf(nodes[end]),
      distance_km: Math.round(legSteps.reduce((s, x) => s + x.segment.distance_km, 0) * 10) / 10,
      segment_ids: legSteps.map((s) => s.segment.id),
      worst_condition: worstCondition(legSteps),
      conditions,
      cargo_weight_kg: cargoKg,
      trips_required: trips,
      estimated_hours: Math.round(legHours(legSteps, category, trips) * 10) / 10,
      warnings,
      is_manual_vehicle: Boolean(overrideCat),
      cost: null,
    });

    if (warnings.length > 0) {
      reviewReasons.push(
        `Leg ${sequence} uses a manually selected ${category.name} that fails ${warnings.length} road rule(s).`,
      );
    }
  }

  const transfers: RouteTransfer[] = [];
  boundaries.forEach((nodeIndex, idx) => {
    const fromLeg = legs[idx];
    const toLeg = legs[idx + 1];
    if (!fromLeg || !toLeg) return;
    const engineSplit = splitMap.get(nodeIndex);
    const yard = findTransferPoint(network, nodes[nodeIndex], fromLeg.category_code, toLeg.category_code);
    const isManual = !engineSplit;
    const needsReview = yard === null;
    const [lat, lng] = latLngOf(nodes[nodeIndex]);
    const reason = isManual
      ? `Transfer point set manually by operations at ${nameOf(nodes[nodeIndex])}.`
      : engineSplit!.reason;
    if (needsReview) {
      reviewReasons.push(
        `No cargo transfer facility is recorded at ${nameOf(nodes[nodeIndex])} for a ${fromLeg.category_code} to ${toLeg.category_code} handover - flag for manual review.`,
      );
    }
    transfers.push({
      after_leg_sequence: fromLeg.sequence,
      location_id: nodes[nodeIndex],
      location_name: nameOf(nodes[nodeIndex]),
      transfer_point_id: yard?.id ?? null,
      transfer_point_name: yard?.name ?? null,
      from_category: fromLeg.category_code,
      to_category: toLeg.category_code,
      reason,
      needs_manual_review: needsReview,
      is_manual_override: isManual,
      latitude: lat,
      longitude: lng,
      handling_hours: TRANSFER_HANDLING_HOURS,
    });
  });

  const cost = computeCost({
    legs,
    transfers,
    categories: network.categories,
    config: options.pricing,
    cargo_weight_kg: cargoKg,
    endpoints: options.endpoints,
  });
  cost.per_leg.forEach((lc) => {
    const leg = legs.find((l) => l.sequence === lc.sequence);
    if (leg) leg.cost = lc;
  });

  const totalDistance =
    Math.round(steps.reduce((s, x) => s + x.segment.distance_km, 0) * 10) / 10;
  const drivingHours = legs.reduce((s, l) => s + l.estimated_hours, 0);
  const totalHours =
    Math.round(
      (drivingHours + LOADING_HOURS + transfers.length * TRANSFER_HANDLING_HOURS) * 10,
    ) / 10;

  return {
    ...base,
    feasible: blockers.length === 0 && legs.length > 0,
    blockers,
    needs_manual_review: reviewReasons.length > 0 || transfers.some((t) => t.needs_manual_review),
    review_reasons: Array.from(new Set(reviewReasons)),
    steps,
    legs,
    transfers,
    total_distance_km: totalDistance,
    total_hours: totalHours,
    compatibility,
    cost,
  };
}
