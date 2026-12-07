import { LOADING_HOURS } from './constants';
import type {
  CostBreakdown,
  CostLine,
  LegCost,
  PricingConfig,
  RoadCondition,
  RouteLeg,
  RouteTransfer,
  VehicleCategory,
} from './types';

export const COST_LINE_LABELS: Record<string, string> = {
  fuel: 'Fuel',
  driver: 'Driver and helper allowance',
  operating: 'Vehicle operating cost',
  terrain: 'Terrain surcharge',
  handling: 'Loading / unloading',
  transfer: 'Cargo transfer',
  tolls: 'Tolls and permits',
};

export const DEFAULT_PRICING_CONFIG: Omit<PricingConfig, 'id' | 'updated_at'> = {
  fuel_price_npr: 165,
  driver_allowance_per_day_npr: 2200,
  helper_allowance_per_day_npr: 1200,
  working_hours_per_day: 9,
  loading_per_tonne_npr: 260,
  unloading_per_tonne_npr: 240,
  transfer_handling_per_tonne_npr: 420,
  transfer_fixed_npr: 6500,
  toll_per_leg_npr: 1800,
  misc_percent: 4,
  margin_percent: 18,
  surcharge_good_percent: 0,
  surcharge_caution_percent: 10,
  surcharge_difficult_percent: 22,
};

function surchargePercent(config: PricingConfig, condition: RoadCondition): number {
  switch (condition) {
    case 'good':
      return config.surcharge_good_percent;
    case 'caution':
      return config.surcharge_caution_percent;
    case 'difficult':
      return config.surcharge_difficult_percent;
    default:
      return 0;
  }
}

const round = (n: number) => Math.round(n * 100) / 100;

export interface CostInput {
  legs: RouteLeg[];
  transfers: RouteTransfer[];
  categories: VehicleCategory[];
  config: PricingConfig;
  cargo_weight_kg: number;
  /**
   * Whether this chain starts at the loading point and ends at the delivery
   * point. Both default to true. A chain that is one piece of a larger journey
   * - the shared stretch of a co-load, or the onward run after it - sets the
   * end it does not own to false, so loading and unloading are charged once
   * for the whole journey rather than once per piece.
   */
  endpoints?: { loading?: boolean; unloading?: boolean };
}

/**
 * Dynamic transportation cost. Every number below is derived from the route,
 * the vehicle category table and the editable pricing configuration - nothing
 * is hard coded, so changing fuel price, cargo weight, road conditions,
 * transfer points or truck types changes the result.
 */
export function computeCost(input: CostInput): CostBreakdown {
  const { legs, transfers, categories, config } = input;
  const chargeLoading = input.endpoints?.loading ?? true;
  const chargeUnloading = input.endpoints?.unloading ?? true;
  const tonnes = input.cargo_weight_kg / 1000;
  const byCode = new Map(categories.map((c) => [c.code, c]));
  const perLeg: LegCost[] = [];
  const totals = new Map<string, number>();

  const add = (key: string, amount: number) => {
    totals.set(key, (totals.get(key) ?? 0) + amount);
  };

  legs.forEach((leg, index) => {
    const cat = byCode.get(leg.category_code);
    if (!cat) return;
    const trips = Math.max(1, leg.trips_required);
    // Loaded km plus the empty return run for every extra trip.
    const runs = 2 * trips - 1;
    const vehicleKm = leg.distance_km * runs;

    const fuel = vehicleKm * (cat.fuel_consumption_l_per_100km / 100) * config.fuel_price_npr;
    const operating = vehicleKm * cat.base_operating_cost_per_km;

    const legHours = leg.estimated_hours || leg.distance_km / 25;
    const days = Math.max(1, Math.ceil(legHours / config.working_hours_per_day));
    const driver =
      days * (config.driver_allowance_per_day_npr + config.helper_allowance_per_day_npr);

    let terrain = 0;
    (Object.keys(leg.conditions) as RoadCondition[]).forEach((condition) => {
      const km = leg.conditions[condition] ?? 0;
      if (!km) return;
      terrain +=
        km * runs * cat.base_operating_cost_per_km * (surchargePercent(config, condition) / 100);
    });

    const tolls = config.toll_per_leg_npr * trips;

    const legTonnes = Math.min(tonnes, (cat.max_payload_kg / 1000) * trips);
    let handling = 0;
    if (index === 0 && chargeLoading) handling += legTonnes * config.loading_per_tonne_npr;
    if (index === legs.length - 1 && chargeUnloading) {
      handling += legTonnes * config.unloading_per_tonne_npr;
    }

    const transfer = transfers
      .filter((t) => t.after_leg_sequence === leg.sequence)
      .reduce(
        (sum) => sum + legTonnes * config.transfer_handling_per_tonne_npr + config.transfer_fixed_npr,
        0,
      );

    const lines: CostLine[] = [
      { key: 'fuel', label: COST_LINE_LABELS.fuel, amount_npr: round(fuel) },
      { key: 'driver', label: COST_LINE_LABELS.driver, amount_npr: round(driver) },
      { key: 'operating', label: COST_LINE_LABELS.operating, amount_npr: round(operating) },
      { key: 'terrain', label: COST_LINE_LABELS.terrain, amount_npr: round(terrain) },
      { key: 'handling', label: COST_LINE_LABELS.handling, amount_npr: round(handling) },
      { key: 'transfer', label: COST_LINE_LABELS.transfer, amount_npr: round(transfer) },
      { key: 'tolls', label: COST_LINE_LABELS.tolls, amount_npr: round(tolls) },
    ].filter((l) => l.amount_npr > 0);

    lines.forEach((l) => add(l.key, l.amount_npr));

    perLeg.push({
      sequence: leg.sequence,
      lines,
      total_npr: round(lines.reduce((s, l) => s + l.amount_npr, 0)),
    });
  });

  const lines: CostLine[] = ['fuel', 'driver', 'operating', 'terrain', 'handling', 'transfer', 'tolls']
    .filter((key) => (totals.get(key) ?? 0) > 0)
    .map((key) => ({
      key,
      label: COST_LINE_LABELS[key] ?? key,
      amount_npr: round(totals.get(key) ?? 0),
    }));

  const subtotal = round(lines.reduce((s, l) => s + l.amount_npr, 0));
  const misc = round(subtotal * (config.misc_percent / 100));
  const costSubtotal = round(subtotal + misc);
  const margin = round(costSubtotal * (config.margin_percent / 100));
  const finalPrice = round(costSubtotal + margin);
  const totalKm = legs.reduce((s, l) => s + l.distance_km, 0);

  return {
    lines,
    subtotal_npr: subtotal,
    misc_npr: misc,
    cost_subtotal_npr: costSubtotal,
    margin_npr: margin,
    final_price_npr: finalPrice,
    price_per_tonne_npr: tonnes > 0 ? round(finalPrice / tonnes) : 0,
    cost_per_km_npr: totalKm > 0 ? round(finalPrice / totalKm) : 0,
    margin_percent: config.margin_percent,
    per_leg: perLeg,
    currency: 'NPR',
  };
}

/** Hours of handling time added on top of driving time. */
export function handlingHours(transfers: RouteTransfer[]): number {
  return LOADING_HOURS + transfers.reduce((s, t) => s + t.handling_hours, 0);
}
