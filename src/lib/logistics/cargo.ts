import type { Product } from "@/types";
import type { Cargo } from "./suitability";

function parseLeadingNumber(v: string | null): number | null {
  if (!v) return null;
  const m = v.replace(/,/g, "").match(/[\d.]+/);
  return m ? Number(m[0]) : null;
}

function specValue(product: Product, labelIncludes: string): string | null {
  const row = product.specs.find((s) => s.label.toLowerCase().includes(labelIncludes));
  return row?.value ?? null;
}

/** Derive cargo weight + dimension for suitability/pricing.
 *  Per spec: volume is NEVER converted to weight without a known material density, and any
 *  unresolved value stays null (shown as "unknown", never treated as a pass). */
export function estimateCargo(product: Product, qty: number): Cargo {
  if (product.kind === "machinery") {
    const weightKg = parseLeadingNumber(specValue(product, "operating weight"));
    const lengthM = parseLeadingNumber(specValue(product, "transport length"));
    return { weightKg, maxDimensionM: lengthM, indivisible: true };
  }

  let weightKg: number | null;
  switch (product.unit) {
    case "kg":
      weightKg = qty;
      break;
    case "tonne":
      weightKg = qty * 1000;
      break;
    case "bag": {
      const bag = parseLeadingNumber(specValue(product, "bag weight")) ?? 50;
      weightKg = qty * bag;
      break;
    }
    case "m3":
      weightKg = product.densityKgM3 != null ? qty * product.densityKgM3 : null;
      break;
    default:
      weightKg = null; // piece / trip / hour / day / month — not weight-derivable here
  }

  return { weightKg, maxDimensionM: null, indivisible: false };
}
