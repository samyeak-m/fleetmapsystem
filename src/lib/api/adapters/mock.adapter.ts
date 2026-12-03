import type { Api, DeliveryRequest, DeliveryResult, ProductQuery } from "@/lib/api/types";
import type { DeliveryEstimate, Paginated } from "@/types";
import {
  categories,
  orders,
  products,
  quotations,
  rates,
  roadConditions,
  suppliers,
  vehicles,
  warehouses,
} from "@/mocks/data";
import { buildRouteGeometry } from "@/mocks/geo";
import { evaluateSuitability, type RouteConditionSummary } from "@/lib/logistics/suitability";
import { computeEstimate } from "@/lib/logistics/pricing";

const delay = (ms = 260) => new Promise((r) => setTimeout(r, ms));

function routeConditions(): RouteConditionSummary {
  const current = roadConditions.filter((r) => r.state === "current" || r.state === "active_closure");
  const order = ["good", "fair", "poor", "very_poor"] as const;
  let worst: RouteConditionSummary["worstCondition"] = "unknown";
  for (const r of current) {
    const idx = order.indexOf(r.condition as (typeof order)[number]);
    if (idx >= 0 && (worst === "unknown" || order.indexOf(worst) < idx)) {
      worst = order[idx];
    }
  }
  return {
    // ponytail: the demo corridor doesn't intersect the one closed road. Real routing tests the
    // route geometry against closure segments; here we keep closure off-route but surface the
    // unverified hazard as a review item so the verdict lands on "manual review", not a blanket fail.
    hasActiveClosure: false,
    hasUnverifiedHazard: roadConditions.some((r) => r.state === "unverified"),
    worstCondition: worst,
  };
}

function paginate<T>(items: T[], page = 1, perPage = 12): Paginated<T> {
  const start = (page - 1) * perPage;
  return { items: items.slice(start, start + perPage), page, perPage, total: items.length };
}

export const mockAdapter: Api = {
  async listCategories() {
    await delay(120);
    return categories;
  },

  async listProducts(query: ProductQuery) {
    await delay();
    let list = [...products];
    if (query.q) {
      const q = query.q.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.supplierName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q),
      );
    }
    if (query.categoryId) list = list.filter((p) => p.categoryId === query.categoryId);
    if (query.supplierId) list = list.filter((p) => p.supplierId === query.supplierId);
    if (query.district) list = list.filter((p) => p.district === query.district);
    if (query.kind) list = list.filter((p) => p.kind === query.kind);
    if (query.availability) list = list.filter((p) => p.availability === query.availability);

    switch (query.sort) {
      case "price_asc":
        list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
        break;
      case "price_desc":
        list.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
        break;
      case "name":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }
    return paginate(list, query.page ?? 1, query.perPage ?? 12);
  },

  async getProductBySlug(slug: string) {
    await delay(160);
    return products.find((p) => p.slug === slug) ?? null;
  },

  async listFeaturedProducts() {
    await delay(140);
    return products.filter((p) => ["p1", "p4", "p7", "p11"].includes(p.id));
  },

  async listSuppliers() {
    await delay(160);
    return suppliers;
  },

  async getSupplierBySlug(slug: string) {
    await delay(180);
    const supplier = suppliers.find((s) => s.slug === slug);
    if (!supplier) return null;
    return { supplier, products: products.filter((p) => p.supplierId === supplier.id) };
  },

  async listWarehouses() {
    await delay(100);
    return warehouses;
  },

  async listVehicles() {
    await delay(140);
    return vehicles;
  },

  async listRates() {
    await delay(120);
    return rates;
  },

  async listRoadConditions() {
    await delay(160);
    return roadConditions;
  },

  async calculateDelivery(req: DeliveryRequest): Promise<DeliveryResult> {
    await delay(650); // engines run on the backend in production
    const { geometry, distanceKm } = buildRouteGeometry(req.origin, req.destination);
    const durationMin = Math.round((distanceKm / 24) * 60);
    const cond = routeConditions();
    const snapshotId = `road-snapshot@${new Date().toISOString().slice(0, 10)}`;

    const route = {
      id: `route-${Date.now()}`,
      geometry,
      distanceKm,
      durationMin,
      warnings: [
        cond.hasActiveClosure ? "An active closure affects part of the corridor." : null,
        cond.hasUnverifiedHazard ? "An unverified landslide is reported near the route." : null,
      ].filter(Boolean) as string[],
      source: "mock-routing-adapter (Valhalla not connected)",
      calculatedAt: new Date().toISOString(),
      roadConditionSnapshotId: snapshotId,
    };

    const pool = req.vehicleIds?.length
      ? vehicles.filter((v) => req.vehicleIds!.includes(v.id))
      : vehicles.filter((v) => v.availability === "available");

    const estimates: DeliveryEstimate[] = pool.map((vehicle) => {
      const weight = req.cargo.weightKg;
      let trips = 1;
      if (weight != null && weight > vehicle.maxPayloadKg && !req.cargo.indivisible) {
        trips = Math.ceil(weight / vehicle.maxPayloadKg);
      }
      const suitability = evaluateSuitability(vehicle, req.cargo, cond);
      const pricing = computeEstimate({ vehicle, distanceKm, returnTrip: req.returnTrip, trips, rates });
      const remainingCapacityKg =
        weight != null ? vehicle.maxPayloadKg * trips - weight : null;

      return {
        id: `est-${vehicle.id}-${Date.now()}`,
        vehicleId: vehicle.id,
        vehicleLabel: `${vehicle.typeLabel} · ${vehicle.registration}`,
        priceKind: "customer_estimate",
        returnTrip: req.returnTrip,
        components: pricing.components,
        total: pricing.total,
        currency: "NPR",
        suitability,
        distanceKm,
        durationMin,
        trips,
        remainingCapacityKg,
        snapshot: pricing.snapshot,
      };
    });

    const verdictRank = { feasible: 0, warning: 1, not_feasible: 2 };
    estimates.sort(
      (a, b) =>
        verdictRank[a.suitability.verdict] - verdictRank[b.suitability.verdict] ||
        a.total - b.total,
    );

    return { route, estimates };
  },

  async listOrders() {
    await delay(180);
    return orders;
  },

  async getOrder(code: string) {
    await delay(140);
    return orders.find((o) => o.code === code) ?? null;
  },

  async listQuotations() {
    await delay(160);
    return quotations;
  },

  async getQuotation(code: string) {
    await delay(140);
    return quotations.find((q) => q.code === code) ?? null;
  },
};
