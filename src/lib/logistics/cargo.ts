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
    return { weightKg, maxDimensionM: lengthM, indivisible: true, heaviestPieceKg: weightKg };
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

  return { weightKg, maxDimensionM: null, indivisible: false, heaviestPieceKg: null };
}

export interface CargoLine {
  product: Product;
  qty: number;
}

/** One load from several lines. Any unknown weight or machine length makes that total unknown. */
export function combineCargo(lines: CargoLine[]): Cargo {
  const parts = lines.map((l) => estimateCargo(l.product, l.qty));
  const pieces = parts.filter((c) => c.indivisible);
  const sum = (xs: (number | null)[]) => (xs.some((x) => x == null) ? null : xs.reduce<number>((a, x) => a + x!, 0));
  const max = (xs: (number | null)[]) => (xs.some((x) => x == null) ? null : Math.max(...(xs as number[])));
  return {
    weightKg: parts.length ? sum(parts.map((c) => c.weightKg)) : null,
    maxDimensionM: pieces.length ? max(pieces.map((c) => c.maxDimensionM)) : null,
    indivisible: pieces.length > 0,
    heaviestPieceKg: pieces.length ? max(pieces.map((c) => c.heaviestPieceKg)) : null,
  };
}
