import type { PricingConfig, VehicleCategory } from "./types";

/** [label, min, max] for every editable number; the forms and the server check both read these. */
export const PRICING_LIMITS: Record<keyof Omit<PricingConfig, "id" | "updated_at">, [string, number, number]> = {
  fuel_price_npr: ["Diesel price (NPR per litre)", 1, 1000],
  driver_allowance_per_day_npr: ["Driver allowance per day", 0, 100_000],
  helper_allowance_per_day_npr: ["Helper allowance per day", 0, 100_000],
  working_hours_per_day: ["Working hours per day", 1, 24],
  loading_per_tonne_npr: ["Loading per tonne", 0, 100_000],
  unloading_per_tonne_npr: ["Unloading per tonne", 0, 100_000],
  transfer_handling_per_tonne_npr: ["Transfer handling per tonne", 0, 100_000],
  transfer_fixed_npr: ["Fixed transfer charge", 0, 1_000_000],
  toll_per_leg_npr: ["Toll per leg", 0, 100_000],
  misc_percent: ["Miscellaneous (%)", 0, 100],
  margin_percent: ["Margin (%)", 0, 100],
  surcharge_good_percent: ["Good road surcharge (%)", 0, 100],
  surcharge_caution_percent: ["Caution road surcharge (%)", 0, 100],
  surcharge_difficult_percent: ["Difficult road surcharge (%)", 0, 100],
};

export const CATEGORY_LIMITS: Partial<Record<keyof VehicleCategory, [string, number, number]>> = {
  max_payload_kg: ["Payload (kg)", 500, 60_000],
  tare_tonnes: ["Unladen weight (t)", 0.5, 30],
  width_m: ["Width (m)", 1, 5],
  height_m: ["Height (m)", 1, 6],
  length_m: ["Length (m)", 2, 25],
  turning_radius_m: ["Turning radius (m)", 3, 30],
  axle_load_tonnes: ["Axle load (t)", 1, 20],
  fuel_consumption_l_per_100km: ["Fuel use (l per 100 km)", 5, 100],
  base_operating_cost_per_km: ["Operating cost per km", 1, 1000],
  max_gradient_percent: ["Steepest gradient (%)", 1, 40],
  required_clearance_m: ["Side clearance (m)", 0, 2],
  speed_factor: ["Speed factor", 0.2, 1.5],
};
