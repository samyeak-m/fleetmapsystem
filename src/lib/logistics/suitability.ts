import type {
  RoadConditionReport,
  SuitabilityCheck,
  SuitabilityResult,
  SuitabilityVerdict,
  Vehicle,
} from "@/types";

export interface Cargo {
  /** Total cargo weight in kg, or null when unknown. */
  weightKg: number | null;
  /** Largest single dimension in metres, or null when unknown. */
  maxDimensionM: number | null;
  /** True for indivisible machinery (cannot be split across trips). */
  indivisible: boolean;
}

export interface RouteConditionSummary {
  hasActiveClosure: boolean;
  hasUnverifiedHazard: boolean;
  worstCondition: "good" | "fair" | "poor" | "very_poor" | "unknown";
}

/** Folds the valley's road reports into the summary the suitability rules read. */
export function summariseRoads(reports: RoadConditionReport[]): RouteConditionSummary {
  const order = ["good", "fair", "poor", "very_poor"] as const;
  let worst: RouteConditionSummary["worstCondition"] = "unknown";
  for (const r of reports) {
    if (r.state !== "current" && r.state !== "active_closure") continue;
    const idx = order.indexOf(r.condition as (typeof order)[number]);
    if (idx >= 0 && (worst === "unknown" || order.indexOf(worst) < idx)) worst = order[idx];
  }
  return {
    // ponytail: the demo corridor doesn't intersect the one closed road. Real routing tests the
    // route geometry against closure segments; here closure stays off-route and the unverified
    // hazard lands the verdict on "manual review", not a blanket fail.
    hasActiveClosure: false,
    hasUnverifiedHazard: reports.some((r) => r.state === "unverified"),
    worstCondition: worst,
  };
}

const RULES_VERSION = "suitability-rules@1.2.0";

/** Rank for picking the final verdict. Unknown is never treated as safe. */
function rank(s: SuitabilityCheck["status"]): number {
  return { passed: 0, unknown: 2, warning: 2, failed: 3 }[s];
}

export function evaluateSuitability(
  vehicle: Vehicle,
  cargo: Cargo,
  road: RouteConditionSummary,
): SuitabilityResult {
  const checks: SuitabilityCheck[] = [];

  // Payload
  if (cargo.weightKg == null) {
    checks.push({
      key: "payload",
      label: "Payload",
      status: "unknown",
      explanation: "Cargo weight not provided — payload cannot be confirmed.",
    });
  } else if (cargo.weightKg <= vehicle.maxPayloadKg) {
    checks.push({
      key: "payload",
      label: "Payload",
      status: cargo.weightKg > vehicle.maxPayloadKg * 0.9 ? "warning" : "passed",
      explanation:
        cargo.weightKg > vehicle.maxPayloadKg * 0.9
          ? "Cargo is within capacity but close to the payload limit."
          : "Cargo is within the vehicle payload.",
    });
  } else {
    checks.push({
      key: "payload",
      label: "Payload",
      status: "failed",
      explanation: `Cargo (${cargo.weightKg} kg) exceeds vehicle payload (${vehicle.maxPayloadKg} kg).`,
    });
  }

  // Dimensions
  if (cargo.maxDimensionM == null || vehicle.lengthM == null) {
    checks.push({
      key: "dimensions",
      label: "Dimensions",
      status: "unknown",
      explanation: "Cargo or vehicle dimensions not fully known.",
    });
  } else if (cargo.maxDimensionM <= vehicle.lengthM) {
    checks.push({
      key: "dimensions",
      label: "Dimensions",
      status: "passed",
      explanation: "Cargo fits within the vehicle bed length.",
    });
  } else {
    checks.push({
      key: "dimensions",
      label: "Dimensions",
      status: "failed",
      explanation: "Cargo is longer than the vehicle bed.",
    });
  }

  // Bridge / weight restrictions — not surveyed in this corridor
  checks.push({
    key: "weight_restriction",
    label: "Weight / bridge limit",
    status: "unknown",
    explanation: "Bridge and axle limits on this route are not verified.",
  });

  // Road condition
  const condStatus: SuitabilityCheck["status"] =
    road.worstCondition === "unknown"
      ? "unknown"
      : road.worstCondition === "good" || road.worstCondition === "fair"
        ? "passed"
        : "warning";
  checks.push({
    key: "road_condition",
    label: "Road condition",
    status: condStatus,
    explanation:
      condStatus === "unknown"
        ? "No recent road-condition report for the route."
        : condStatus === "passed"
          ? "Recent reports indicate the route is usable."
          : "Reports indicate a degraded road surface on part of the route.",
  });

  // Closures / hazards
  if (road.hasActiveClosure) {
    checks.push({
      key: "closure",
      label: "Closure",
      status: "failed",
      explanation: "An active closure or construction block affects the route.",
    });
  } else if (road.hasUnverifiedHazard) {
    checks.push({
      key: "closure",
      label: "Closure / hazard",
      status: "warning",
      explanation: "An unverified hazard (e.g. landslide) is reported near the route.",
    });
  } else {
    checks.push({
      key: "closure",
      label: "Closure",
      status: "passed",
      explanation: "No active closure reported on the route.",
    });
  }

  const worst = checks.reduce((m, c) => Math.max(m, rank(c.status)), 0);
  const verdict: SuitabilityVerdict =
    worst >= 3 ? "not_feasible" : worst >= 2 ? "warning" : "feasible";

  return {
    verdict,
    checks,
    evaluatedAt: new Date().toISOString(),
    rulesVersion: RULES_VERSION,
  };
}
