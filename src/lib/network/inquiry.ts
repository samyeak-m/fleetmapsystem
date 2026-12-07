import type { InquiryEstimate, RoutePlan } from './types';

/**
 * Turns a route plan into the indicative figure shown on an inquiry.
 *
 * It is the same engine output the operations desk sees, reduced to what a
 * customer needs: how far, how long, how many trucks and roughly what it
 * costs. It is indicative - nothing is reserved and the desk still prices the
 * real job - which is why the UI that shows it says so every time.
 */
export function estimateFromPlan(
  plan: RoutePlan,
  basedOnOrderNumber: string | null,
): InquiryEstimate {
  return {
    feasible: plan.feasible,
    distance_km: plan.total_distance_km,
    total_hours: plan.total_hours,
    truck_legs: plan.legs.length,
    transfers: plan.transfers.length,
    truck_chain: plan.legs.map((l) => l.category_code),
    price_npr: plan.cost?.final_price_npr ?? 0,
    price_per_tonne_npr: plan.cost?.price_per_tonne_npr ?? 0,
    based_on_order_number: basedOnOrderNumber,
    blockers: plan.blockers,
    generated_at: plan.generated_at,
  };
}
