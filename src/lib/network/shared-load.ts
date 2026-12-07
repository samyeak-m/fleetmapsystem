import { findPath, planRoute, tripsRequired, type PlanOptions, type RouteNetwork } from './route-engine';
import type {
  RoutePlan,
  SharedLoadParty,
  SharedLoadPlan,
  SharedLoadShare,
  VehicleCategory,
} from './types';

/**
 * Co-loading: two customers' cargo on one truck for as long as their routes
 * run together, then a truck each from the point where the routes part.
 *
 * The engine does not invent a shortcut. It plans each load on its own first,
 * then looks for the stretch the two paths genuinely have in common, and only
 * calls sharing worthwhile when putting both loads on the same trucks saves
 * real truck-runs on that stretch. If it does not - because the combined
 * weight needs just as many trips, or the routes part at the gate - it says so
 * and leaves the two shipments alone.
 */

const round = (n: number) => Math.round(n * 100) / 100;

/** The node list a path visits, source first. */
function nodesOf(steps: { from_location_id: string; to_location_id: string }[]): string[] {
  if (steps.length === 0) return [];
  return [steps[0].from_location_id, ...steps.map((s) => s.to_location_id)];
}

/** How many loaded runs the cheapest capable truck needs for this weight. */
function tripsForWeight(categories: VehicleCategory[], weightKg: number): number {
  const payloads = categories.map((c) => c.max_payload_kg).filter((p) => p > 0);
  if (payloads.length === 0) return 1;
  const largest = Math.max(...payloads);
  return Math.max(1, Math.ceil(weightKg / largest));
}

export function planSharedLoad(
  network: RouteNetwork,
  parties: [SharedLoadParty, SharedLoadParty],
  options: PlanOptions,
): SharedLoadPlan {
  const generatedAt = new Date().toISOString();
  const [a, b] = parties;
  const combined = a.cargo_weight_kg + b.cargo_weight_kg;
  const nameOf = (id: string) => network.locations.find((l) => l.id === id)?.name ?? id;

  const empty: SharedLoadPlan = {
    feasible: false,
    blockers: [],
    notes: [],
    parties: [a, b],
    combined_weight_kg: combined,
    from_location_id: null,
    from_location_name: null,
    split_location_id: null,
    split_location_name: null,
    shared_distance_km: 0,
    split_handling_npr: 0,
    shared_plan: null,
    onward_plans: [],
    shares: [],
    total_npr: 0,
    alone_total_npr: 0,
    saving_npr: 0,
    saving_percent: 0,
    trips_saved: 0,
    generated_at: generatedAt,
  };

  if (a.customer_id === b.customer_id) {
    return { ...empty, blockers: ['Both loads belong to the same customer - nothing to share.'] };
  }

  // 1. What each load costs on its own. This is the honest baseline.
  const soloA = planRoute(
    network,
    {
      from_location_id: a.from_location_id,
      to_location_id: a.to_location_id,
      cargo_weight_kg: a.cargo_weight_kg,
    },
    options,
  );
  const soloB = planRoute(
    network,
    {
      from_location_id: b.from_location_id,
      to_location_id: b.to_location_id,
      cargo_weight_kg: b.cargo_weight_kg,
    },
    options,
  );
  const aloneTotal = (soloA.cost?.final_price_npr ?? 0) + (soloB.cost?.final_price_npr ?? 0);

  if (!soloA.feasible || !soloB.feasible) {
    return {
      ...empty,
      alone_total_npr: round(aloneTotal),
      blockers: [
        ...(soloA.feasible ? [] : [`${a.customer_name}: ${soloA.blockers[0] ?? 'no route'}`]),
        ...(soloB.feasible ? [] : [`${b.customer_name}: ${soloB.blockers[0] ?? 'no route'}`]),
      ],
    };
  }

  if (a.from_location_id !== b.from_location_id) {
    return {
      ...empty,
      alone_total_npr: round(aloneTotal),
      blockers: [
        `The two loads start from different places (${nameOf(a.from_location_id)} and ${nameOf(
          b.from_location_id,
        )}). Co-loading here would mean an extra collection run, so the engine does not propose it.`,
      ],
    };
  }

  // 2. The stretch the two paths actually have in common, walking from the
  //    source until the routes part.
  const stepsA = findPath(network, a.from_location_id, a.to_location_id, combined);
  const stepsB = findPath(network, b.from_location_id, b.to_location_id, combined);
  if (!stepsA || !stepsB || stepsA.length === 0 || stepsB.length === 0) {
    return {
      ...empty,
      alone_total_npr: round(aloneTotal),
      blockers: [
        'No open road path carries the combined load out of the source. Each load can still run on its own truck.',
      ],
    };
  }

  const nodesA = nodesOf(stepsA);
  const nodesB = nodesOf(stepsB);
  let common = 0;
  while (
    common + 1 < nodesA.length &&
    common + 1 < nodesB.length &&
    nodesA[common + 1] === nodesB[common + 1]
  ) {
    common += 1;
  }

  const splitId = nodesA[common];
  const sharedKm =
    Math.round(stepsA.slice(0, common).reduce((s, x) => s + x.segment.distance_km, 0) * 10) / 10;

  if (common === 0) {
    return {
      ...empty,
      from_location_id: a.from_location_id,
      from_location_name: nameOf(a.from_location_id),
      alone_total_npr: round(aloneTotal),
      blockers: [
        `The routes part at ${nameOf(
          a.from_location_id,
        )}, so there is no stretch to share. Send a truck each.`,
      ],
    };
  }

  // 3. Would one truck carrying both actually save runs on that stretch?
  const sharedTrips = tripsForWeight(network.categories, combined);
  const separateTrips =
    tripsForWeight(network.categories, a.cargo_weight_kg) +
    tripsForWeight(network.categories, b.cargo_weight_kg);
  const tripsSaved = separateTrips - sharedTrips;

  // 4. Plan the shared run, then one onward run each.
  const sharedPlan = planRoute(
    network,
    { from_location_id: a.from_location_id, to_location_id: splitId, cargo_weight_kg: combined },
    { ...options, endpoints: { loading: true, unloading: false } },
  );
  /**
   * A customer whose own site is the split point has nothing further to
   * travel: their cargo simply comes off there. Planning a zero-length run
   * would be meaningless, so there is no onward plan and no onward cost.
   */
  const onwardFor = (party: SharedLoadParty) => {
    if (party.to_location_id === splitId) {
      const tonnes = party.cargo_weight_kg / 1000;
      return {
        plan: null as RoutePlan | null,
        cost: round(tonnes * options.pricing.unloading_per_tonne_npr),
        dropsAtSplit: true,
      };
    }
    const plan = planRoute(
      network,
      {
        from_location_id: splitId,
        to_location_id: party.to_location_id,
        cargo_weight_kg: party.cargo_weight_kg,
      },
      // The onward run does not load: the cargo is already on a truck and the
      // handover at the split is charged once, below.
      { ...options, endpoints: { loading: false, unloading: true } },
    );
    return { plan, cost: plan.cost?.final_price_npr ?? 0, dropsAtSplit: false };
  };

  const onA = onwardFor(a);
  const onB = onwardFor(b);

  const blockers: string[] = [];
  if (!sharedPlan.feasible) {
    blockers.push(
      `The combined ${(combined / 1000).toFixed(1)} t cannot be carried to ${nameOf(splitId)}: ${
        sharedPlan.blockers[0] ?? 'no capable truck on that road'
      }`,
    );
  }
  if (onA.plan && !onA.plan.feasible) {
    blockers.push(`${a.customer_name}: ${onA.plan.blockers[0] ?? 'no onward route'}`);
  }
  if (onB.plan && !onB.plan.feasible) {
    blockers.push(`${b.customer_name}: ${onB.plan.blockers[0] ?? 'no onward route'}`);
  }

  const notes: string[] = [];
  if (onA.dropsAtSplit) {
    notes.push(`${a.customer_name}'s cargo comes off at ${nameOf(splitId)} - their site is the split point.`);
  }
  if (onB.dropsAtSplit) {
    notes.push(`${b.customer_name}'s cargo comes off at ${nameOf(splitId)} - their site is the split point.`);
  }
  if (tripsSaved <= 0) {
    notes.push(
      `Sharing saves no truck-runs here: ${(combined / 1000).toFixed(
        1,
      )} t still needs ${sharedTrips} run(s) on the shared stretch, the same as sending a truck each. The figures below are what it would cost, not a recommendation.`,
    );
  }

  // The handover at the split is a real cost and belongs to neither party
  // alone, so it is charged once over the combined load and shared by weight.
  const splitHandlingNpr =
    onA.dropsAtSplit && onB.dropsAtSplit
      ? 0
      : round(
          (combined / 1000) * options.pricing.transfer_handling_per_tonne_npr +
            options.pricing.transfer_fixed_npr,
        );

  const sharedCost = (sharedPlan.cost?.final_price_npr ?? 0) + splitHandlingNpr;
  const onwardCost = { a: onA.cost, b: onB.cost };

  // 5. Split the shared stretch by weight. Each customer keeps their own
  //    onward run in full.
  const shareOf = (weight: number) => (combined > 0 ? weight / combined : 0.5);
  const buildShare = (
    party: SharedLoadParty,
    own: number,
    solo: RoutePlan,
  ): SharedLoadShare => {
    const fraction = shareOf(party.cargo_weight_kg);
    const sharedSlice = sharedCost * fraction;
    const total = sharedSlice + own;
    const alone = solo.cost?.final_price_npr ?? 0;
    const saving = alone - total;
    return {
      customer_id: party.customer_id,
      customer_name: party.customer_name,
      order_number: party.order_number,
      cargo_weight_kg: party.cargo_weight_kg,
      weight_share_percent: Math.round(fraction * 1000) / 10,
      shared_leg_npr: round(sharedSlice),
      own_leg_npr: round(own),
      total_npr: round(total),
      alone_npr: round(alone),
      saving_npr: round(saving),
      saving_percent: alone > 0 ? Math.round((saving / alone) * 1000) / 10 : 0,
    };
  };

  const shares = [buildShare(a, onwardCost.a, soloA), buildShare(b, onwardCost.b, soloB)];
  const total = sharedCost + onwardCost.a + onwardCost.b;
  const saving = aloneTotal - total;

  const sharedTruck = sharedPlan.legs[0]?.category_code;
  if (sharedTruck) {
    const cat = network.categories.find((c) => c.code === sharedTruck);
    if (cat && tripsRequired(combined, cat) > 1) {
      notes.push(
        `The combined load needs ${tripsRequired(
          combined,
          cat,
        )} runs of the ${cat.name} on the first leg - the shared saving is smaller than the headline suggests.`,
      );
    }
  }

  return {
    feasible: blockers.length === 0,
    blockers,
    notes,
    parties: [a, b],
    combined_weight_kg: combined,
    from_location_id: a.from_location_id,
    from_location_name: nameOf(a.from_location_id),
    split_location_id: splitId,
    split_location_name: nameOf(splitId),
    shared_distance_km: sharedKm,
    split_handling_npr: splitHandlingNpr,
    shared_plan: sharedPlan,
    onward_plans: [
      {
        customer_id: a.customer_id,
        customer_name: a.customer_name,
        drops_at_split: onA.dropsAtSplit,
        plan: onA.plan,
      },
      {
        customer_id: b.customer_id,
        customer_name: b.customer_name,
        drops_at_split: onB.dropsAtSplit,
        plan: onB.plan,
      },
    ],
    shares,
    total_npr: round(total),
    alone_total_npr: round(aloneTotal),
    saving_npr: round(saving),
    saving_percent: aloneTotal > 0 ? Math.round((saving / aloneTotal) * 1000) / 10 : 0,
    trips_saved: tripsSaved,
    generated_at: generatedAt,
  };
}
