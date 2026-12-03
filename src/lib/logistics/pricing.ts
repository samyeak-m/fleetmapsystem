import type { CostComponent, Rate, Vehicle } from "@/types";

const FORMULA_VERSION = "delivery-formula@2.0.0";

export interface PricingInput {
  vehicle: Vehicle;
  distanceKm: number;
  returnTrip: boolean;
  trips: number;
  rates: Rate[];
}

function rateAmount(rates: Rate[], type: Rate["type"], fallback = 0): number {
  return rates.find((r) => r.type === type && r.status === "active")?.amount ?? fallback;
}

/** Fuel litres = distance × consumption(L/100km) ÷ 100. */
function fuelLitres(distanceKm: number, per100: number | null): number {
  if (per100 == null) return 0;
  return (distanceKm * per100) / 100;
}

export interface PricingOutput {
  components: CostComponent[];
  total: number;
  snapshot: {
    formulaVersion: string;
    fuelRateVersion: string;
    vehicleProfileVersion: string;
    operationalRateVersion: string;
    calculatedAt: string;
  };
  fuelKnown: boolean;
}

export function computeEstimate(input: PricingInput): PricingOutput {
  const { vehicle, distanceKm, returnTrip, trips, rates } = input;
  const fuelPrice = rateAmount(rates, "fuel");
  const fuelKnown = vehicle.loadedFuelPer100 != null;

  const loadedLitres = fuelLitres(distanceKm, vehicle.loadedFuelPer100);
  const emptyLitres = returnTrip ? fuelLitres(distanceKm, vehicle.emptyFuelPer100) : 0;
  const fuelCostPerTrip = (loadedLitres + emptyLitres) * fuelPrice;

  const driver = rateAmount(rates, "driver_wage");
  const helper = rateAmount(rates, "helper_wage");
  const loading = rateAmount(rates, "loading");
  const unloading = rateAmount(rates, "unloading");
  const toll = rateAmount(rates, "toll") * (returnTrip ? 2 : 1);

  const perTripDirect = fuelCostPerTrip + driver + helper + loading + unloading + toll;
  const direct = perTripDirect * trips;

  const overheadFraction = rateAmount(rates, "overhead", 0.12);
  const marginFraction = rateAmount(rates, "margin", 0.15);
  const overhead = direct * overheadFraction;
  const subtotal = direct + overhead;
  const margin = subtotal * marginFraction;
  const total = Math.round(subtotal + margin);

  const components: CostComponent[] = [
    {
      key: "fuel",
      label: "Fuel",
      amount: Math.round(fuelCostPerTrip * trips),
      note: fuelKnown
        ? `${(loadedLitres + emptyLitres).toFixed(1)} L × ${trips} trip(s)${returnTrip ? ", incl. empty return" : ""}`
        : "Vehicle fuel consumption unknown — fuel not included",
    },
    { key: "driver", label: "Driver", amount: Math.round(driver * trips) },
    { key: "helper", label: "Helper", amount: Math.round(helper * trips) },
    { key: "loading", label: "Loading", amount: Math.round(loading * trips) },
    { key: "unloading", label: "Unloading", amount: Math.round(unloading * trips) },
    { key: "toll", label: "Toll", amount: Math.round(toll * trips) },
    { key: "overhead", label: "Operating overhead", amount: Math.round(overhead) },
    { key: "margin", label: "Provider margin", amount: Math.round(margin) },
  ];

  const ts = new Date().toISOString();
  return {
    components,
    total,
    fuelKnown,
    snapshot: {
      formulaVersion: FORMULA_VERSION,
      fuelRateVersion: rates.find((r) => r.type === "fuel")?.id ?? "unknown",
      vehicleProfileVersion: `vehicle-profile@${vehicle.id}`,
      operationalRateVersion: "op-rates@2026-11",
      calculatedAt: ts,
    },
  };
}
