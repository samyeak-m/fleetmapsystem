import type { Api, DeliveryRequest, DeliveryResult, ProductQuery } from "@/lib/api/types";
import type { DeliveryEstimate, Paginated, VehiclePosition } from "@/types";
import {
  categories,
  drivers,
  orders,
  products,
  quotations,
  rates,
  roadConditions,
  settings,
  suppliers,
  users,
  vehicles,
  warehouses,
} from "@/mocks/data";
import { buildOverview } from "@/mocks/overview";
import { ApiError } from "@/lib/api/http-client";
import { sentenceFromSnake, unitLabel } from "@/lib/formatting";
import { roadNetwork, routeOnRoads } from "@/mocks/geo";
import { evaluateSuitability, tripsFor } from "@/lib/logistics/suitability";
import { roadsOnRoute, summariseRoute, type RoadState } from "@/lib/logistics/route-roads";
import { MAX_VIA } from "@/lib/logistics/via";
import { db } from "@/lib/network/store";
import { computeEstimate } from "@/lib/logistics/pricing";

const GRADE: Record<string, RoadState["grade"]> = { good: "good", fair: "fair", poor: "poor", very_poor: "very_poor", damaged: "very_poor", caution: "fair", difficult: "poor" };
const NATIONAL_LABEL = { good: "Good road", caution: "Caution", difficult: "Difficult road", blocked: "Blocked" };

/** Valley roads (with any newer report on the same road) and the national network, as one list to test a route against. */
function knownRoads(): RoadState[] {
  const valley = roadNetwork.features.map((f) => {
    const name = String(f.properties?.name);
    const report = roadConditions.find((r) => r.roadName.startsWith(name) && r.state !== "historical" && r.state !== "expired");
    const condition = report?.condition ?? f.properties?.condition;
    const state = report?.state ?? f.properties?.state;
    return {
      name, line: (f.geometry as GeoJSON.LineString).coordinates, toleranceM: 150, grade: GRADE[condition] ?? null,
      closed: state === "active_closure", unverified: state === "unverified", label: sentenceFromSnake(condition),
    };
  });
  const national = db().segments.map((s) => ({
    name: s.name, line: s.geometry.map(([lat, lng]) => [lng, lat]), toleranceM: s.geometry_source === "osm_routed" ? 300 : 3000,
    grade: GRADE[s.road_condition] ?? null, closed: s.road_condition === "blocked" || s.passability === "blocked", unverified: false,
    label: NATIONAL_LABEL[s.road_condition],
  }));
  return [...valley, ...national];
}

const delay = (ms = 260) => new Promise((r) => setTimeout(r, ms));

// ponytail: only the last fix per vehicle, kept in localStorage so a driver tab and a dispatch tab in one browser share it; history and Socket.IO push come with the backend.
export const POSITIONS_KEY = "cml.mock.positions";
function readPositions(): Record<string, VehiclePosition> {
  if (typeof localStorage === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(POSITIONS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Mirrors backend validation so the UI handles a 422 the same way in both modes. */
function invalid(message: string): never {
  throw new ApiError(422, message, "validation_failed");
}

const text = (v: string, field: string, max = 120) => {
  const t = v?.trim() ?? "";
  if (!t) invalid(`${field} is required.`);
  if (t.length > max) invalid(`${field} must be ${max} characters or fewer.`);
  return t;
};

const uid = (prefix: string) => `${prefix}${Date.now().toString(36)}`;

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REGISTRATION = /^[A-Z]{2,3} \d{1,2} [A-Z]{2,3} \d{1,4}$/;
const VALLEY = { minLat: 27.5, maxLat: 27.85, minLng: 85.15, maxLng: 85.6 };
const PHONE = /^\d{10}$/;
const DISPATCHABLE = ["confirmed", "awaiting_dispatch"];
const LICENCE = /^[A-Z0-9-]{6,20}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ANSWERABLE = ["enquiry_submitted", "awaiting_supplier"];
// ponytail: the demo session is always Anita's buyer account; the real API takes the buyer from the auth session, never the request body.
const DEMO_BUYER_ID = "u1";
const STOCK = ["in_stock", "low_stock", "made_to_order", "out_of_stock"];
const MANUAL_AVAILABILITY = ["available", "reserved", "under_maintenance", "inactive"];
const today = () => new Date().toLocaleDateString("en-CA");

const int = (v: number, field: string, min: number, max: number) => {
  if (!Number.isInteger(v) || v < min || v > max) invalid(`${field} must be a whole number from ${min} to ${max}.`);
  return v;
};

function paginate<T>(items: T[], page = 1, perPage = 12): Paginated<T> {
  const start = (page - 1) * perPage;
  return { items: structuredClone(items.slice(start, start + perPage)), page, perPage, total: items.length };
}

export const mockAdapter: Api = {
  async listCategories() {
    await delay(120);
    return structuredClone(categories);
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
    return structuredClone(suppliers);
  },

  async getSupplierBySlug(slug: string) {
    await delay(180);
    const supplier = suppliers.find((s) => s.slug === slug);
    if (!supplier) return null;
    return { supplier, products: products.filter((p) => p.supplierId === supplier.id) };
  },

  async listWarehouses() {
    await delay(100);
    return structuredClone(warehouses);
  },

  async listVehicles() {
    await delay(140);
    return structuredClone(vehicles);
  },

  async listRates() {
    await delay(120);
    return structuredClone(rates);
  },

  async listRoadConditions() {
    await delay(160);
    return structuredClone(roadConditions);
  },

  async calculateDelivery(req: DeliveryRequest): Promise<DeliveryResult> {
    await delay(650); // engines run on the backend in production
    const { weightKg, heaviestPieceKg } = req.cargo;
    if (weightKg != null && !(weightKg > 0 && Number.isFinite(weightKg))) invalid("Cargo weight must be more than 0 kg.");
    if (heaviestPieceKg != null && weightKg != null && heaviestPieceKg > weightKg) invalid("A single piece can't weigh more than the whole load.");
    const via = req.via ?? [];
    if (via.length > MAX_VIA) invalid(`A route can pass at most ${MAX_VIA} points.`);
    if (via.some((p) => !Number.isFinite(p?.lat) || !Number.isFinite(p?.lng) || Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180)) invalid("A route point is outside the map.");
    const { geometry, distanceKm, source } = await routeOnRoads(req.origin, req.destination, via);
    const durationMin = Math.round((distanceKm / 24) * 60);
    const cond = summariseRoute(roadsOnRoute(geometry.coordinates, knownRoads()));
    const snapshotId = `road-snapshot@${new Date().toISOString().slice(0, 10)}`;

    const route = {
      id: `route-${Date.now()}`,
      geometry,
      distanceKm,
      durationMin,
      warnings: cond.warnings,
      source,
      calculatedAt: new Date().toISOString(),
      roadConditionSnapshotId: snapshotId,
    };

    const pool = req.vehicleIds?.length
      ? vehicles.filter((v) => req.vehicleIds!.includes(v.id))
      : vehicles.filter((v) => v.availability === "available");

    const estimates: DeliveryEstimate[] = pool.map((vehicle) => {
      const weight = req.cargo.weightKg;
      const trips = tripsFor(vehicle, req.cargo);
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
    return structuredClone(orders);
  },

  async getOrder(code: string) {
    await delay(140);
    return orders.find((o) => o.code === code) ?? null;
  },

  async listQuotations() {
    await delay(160);
    return structuredClone(quotations);
  },

  async getQuotation(code: string) {
    await delay(140);
    return quotations.find((q) => q.code === code) ?? null;
  },

  async getOverview(role) {
    await delay(220);
    return buildOverview(role);
  },

  async listUsers() {
    await delay(160);
    return structuredClone(users);
  },

  async createUser(input) {
    await delay();
    const name = text(input.name, "Name");
    const email = text(input.email, "Email").toLowerCase();
    if (!EMAIL.test(email)) invalid("Enter a valid email address.");
    if (users.some((u) => u.email === email)) invalid("An account with this email already exists.");
    const user = { id: uid("u"), name, email, role: input.role, active: true };
    users.push(user);
    return user;
  },

  async createProduct(input) {
    await delay();
    const name = text(input.name, "Product name");
    const category = categories.find((c) => c.id === input.categoryId) ?? invalid("Choose a category.");
    const warehouse = warehouses.find((w) => w.id === input.warehouseId) ?? invalid("Choose a warehouse.");
    if (input.price != null && !(input.price >= 0)) invalid("Price can't be negative.");
    if (!Number.isInteger(input.minOrderQty) || input.minOrderQty < 1) invalid("Minimum order must be a whole number of at least 1.");
    if (products.some((p) => p.name.toLowerCase() === name.toLowerCase() && p.warehouseId === warehouse.id)) {
      invalid("This warehouse already lists a product with that name.");
    }
    const supplier = suppliers.find((s) => s.id === warehouse.supplierId);
    const product = {
      id: uid("p"), name, slug: `${slugify(name)}-${Date.now().toString(36)}`, kind: category.kind,
      categoryId: category.id, categoryName: category.name,
      supplierId: warehouse.supplierId, supplierName: supplier?.name ?? "Your company", supplierVerified: supplier?.verified ?? false,
      warehouseId: warehouse.id, warehouseName: warehouse.name, district: warehouse.district,
      price: input.price, unit: input.unit, availability: input.availability, minOrderQty: input.minOrderQty,
      image: category.image ?? "/images/cement.jpg", shortDescription: name, specs: [], densityKgM3: null,
    };
    products.unshift(product);
    category.productCount += 1;
    if (supplier) supplier.productCount += 1;
    return product;
  },

  async createWarehouse(input) {
    await delay();
    const name = text(input.name, "Warehouse name");
    const district = text(input.district, "District", 60);
    if (!(input.lat >= VALLEY.minLat && input.lat <= VALLEY.maxLat && input.lng >= VALLEY.minLng && input.lng <= VALLEY.maxLng)) {
      invalid("Location must be inside the Kathmandu valley service area.");
    }
    const warehouse = { id: uid("w"), name, district, lat: input.lat, lng: input.lng, supplierId: "s1" };
    warehouses.push(warehouse);
    return warehouse;
  },

  async createVehicle(input) {
    await delay();
    const registration = text(input.registration, "Registration", 20).toUpperCase().replace(/\s+/g, " ");
    if (!REGISTRATION.test(registration)) invalid("Registration should look like BA 2 KHA 1234.");
    if (vehicles.some((v) => v.registration === registration)) invalid("A vehicle with this registration is already listed.");
    if (!(input.maxPayloadKg > 0 && input.maxPayloadKg <= 60000)) invalid("Payload must be between 1 and 60,000 kg.");
    const vehicle = {
      id: uid("v"), registration, type: input.type, typeLabel: sentenceFromSnake(input.type),
      make: text(input.make, "Make", 40), model: text(input.model, "Model", 40), providerName: text(input.providerName, "Provider", 80),
      maxPayloadKg: input.maxPayloadKg, grossWeightKg: null, lengthM: null, widthM: null, heightM: null,
      groundClearanceM: null, loadedFuelPer100: null, emptyFuelPer100: null,
      availability: "available" as const, verified: false,
    };
    vehicles.push(vehicle);
    return vehicle;
  },

  async createRoadReport(input) {
    await delay();
    const at = new Date().toISOString();
    const report = {
      id: uid("rc"), roadName: text(input.roadName, "Road name"), condition: input.condition, severity: input.severity,
      reporter: input.reporter, reportedAt: at, verified: false, confidence: "low" as const, validFrom: at,
      expectedExpiry: null, state: "unverified" as const,
    };
    roadConditions.unshift(report);
    return report;
  },

  async createEnquiry(input) {
    await delay();
    const product = products.find((p) => p.id === input.productId) ?? invalid("Choose a product.");
    if (!(input.quantity >= product.minOrderQty)) invalid(`Minimum order is ${product.minOrderQty}.`);
    const order = {
      id: uid("o"), buyerId: DEMO_BUYER_ID, code: `ORD-${2052 + orders.length}`, productName: product.name, supplierName: product.supplierName,
      quantity: input.quantity, unit: product.unit, destinationDistrict: text(input.destinationDistrict, "District", 60),
      status: "enquiry_submitted" as const, total: null, createdAt: new Date().toISOString(),
    };
    orders.unshift(order);
    return order;
  },

  async createCategory(input) {
    await delay();
    const name = text(input.name, "Category name", 60);
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) invalid("A category with this name already exists.");
    if (input.kind !== "material" && input.kind !== "machinery") invalid("Choose material or machinery.");
    const category = {
      id: uid("c"), name, slug: slugify(name), kind: input.kind, productCount: 0,
      image: input.kind === "machinery" ? "/images/excavator.jpg" : "/images/cement.jpg",
    };
    categories.push(category);
    return category;
  },

  async createSupplier(input) {
    await delay();
    const name = text(input.name, "Supplier name");
    if (suppliers.some((s) => s.name.toLowerCase() === name.toLowerCase())) invalid("A supplier with this name already exists.");
    const supplier = {
      id: uid("s"), name, slug: slugify(name), district: text(input.district, "District", 60),
      verified: false, rating: null, categories: [], productCount: 0,
      about: input.about ? text(input.about, "About", 280) : undefined,
    };
    suppliers.push(supplier);
    return supplier;
  },

  async createRate(input) {
    await delay();
    if (!(input.amount >= 0)) invalid("Amount can't be negative.");
    if (input.unit.includes("fraction") && input.amount > 1) invalid("A percentage rate must be 100% or less.");
    const at = new Date().toISOString();
    // A new version supersedes the active one; existing quotations keep the version they were priced on.
    for (const r of rates) {
      if (r.type === input.type && r.status === "active") {
        r.status = "superseded";
        r.effectiveEnd = at;
      }
    }
    const rate = {
      id: uid("r"), type: input.type, label: text(input.label, "Label", 60), amount: input.amount,
      unit: text(input.unit, "Unit", 40), currency: "NPR" as const, source: text(input.source, "Source", 80),
      effectiveStart: at, effectiveEnd: null, verifiedAt: at, status: "active" as const,
    };
    rates.unshift(rate);
    return rate;
  },

  async createAssignment(input) {
    await delay();
    const order = orders.find((o) => o.id === input.orderId) ?? invalid("Choose an order.");
    if (!DISPATCHABLE.includes(order.status)) invalid(`${order.code} is not ready for dispatch.`);
    const vehicle = vehicles.find((v) => v.id === input.vehicleId) ?? invalid("Choose a vehicle.");
    if (vehicle.availability !== "available") invalid(`${vehicle.registration} is not available.`);
    if (settings.requireVerifiedVehicles && !vehicle.verified) invalid(`${vehicle.registration} is not verified yet.`);
    const driver = input.driverId ? (drivers.find((d) => d.id === input.driverId) ?? invalid("Choose a driver.")) : null;
    if (driver && driver.status !== "on_duty") invalid(`${driver.name} is not on duty.`);
    if (driver && driver.licenceExpiry < today()) invalid(`${driver.name}'s licence has expired.`);
    order.status = "assigned";
    order.assignedVehicle = { id: vehicle.id, registration: vehicle.registration, typeLabel: vehicle.typeLabel };
    order.driverName = driver?.name ?? null;
    vehicle.availability = "assigned";
    if (driver) {
      driver.status = "on_delivery";
      driver.vehicleRegistration = vehicle.registration;
    }
    return { ...order };
  },

  async listDrivers() {
    await delay(140);
    return structuredClone(drivers);
  },

  async createDriver(input) {
    await delay();
    const phone = input.phone?.trim() ?? "";
    if (!PHONE.test(phone)) invalid("Phone must be exactly 10 digits.");
    if (drivers.some((d) => d.phone === phone)) invalid("A driver with this phone number already exists.");
    const licenceNumber = text(input.licenceNumber, "Licence number", 20).toUpperCase();
    if (!LICENCE.test(licenceNumber)) invalid("Licence number can only use letters, numbers and hyphens.");
    if (drivers.some((d) => d.licenceNumber === licenceNumber)) invalid("A driver with this licence number already exists.");
    if (!ISO_DATE.test(input.licenceExpiry) || Number.isNaN(Date.parse(input.licenceExpiry))) invalid("Enter the licence expiry date.");
    if (input.licenceExpiry < today()) invalid("This licence has expired. Drivers need a valid licence.");
    const driver = {
      id: uid("d"), name: text(input.name, "Name", 80), phone, licenceNumber,
      licenceExpiry: input.licenceExpiry, status: "on_duty" as const, vehicleRegistration: null,
    };
    drivers.push(driver);
    return { ...driver };
  },

  async updateAvailability(input) {
    await delay();
    const vehicle = vehicles.find((v) => v.id === input.vehicleId) ?? invalid("Choose a vehicle.");
    if (!MANUAL_AVAILABILITY.includes(input.availability)) invalid("Choose a valid availability.");
    if (vehicle.availability === "assigned" || vehicle.availability === "on_delivery") {
      invalid(`${vehicle.registration} is on a job. It frees up when the delivery finishes.`);
    }
    vehicle.availability = input.availability;
    return { ...vehicle };
  },

  async sendQuotation(input) {
    await delay();
    const order = orders.find((o) => o.id === input.orderId) ?? invalid("Choose an enquiry.");
    if (!ANSWERABLE.includes(order.status)) invalid(`${order.code} has already been answered.`);
    if (!(input.unitPrice > 0 && input.unitPrice <= 10_000_000)) invalid("Unit price must be more than 0 and at most NPR 1,00,00,000.");
    const validDays = int(input.validDays, "Valid for", 1, 30);
    const at = new Date();
    const total = Math.round(input.unitPrice * order.quantity * 100) / 100;
    const quotation = {
      id: uid("q"), buyerId: order.buyerId, code: `QTN-${5522 + quotations.length}`, productName: order.productName, quantity: order.quantity,
      unit: order.unit, destinationDistrict: order.destinationDistrict, currentVersion: 1, distanceKm: null, durationMin: null,
      warnings: [],
      versions: [{
        version: 1, total, createdAt: at.toISOString(), status: "sent" as const,
        validUntil: new Date(at.getTime() + validDays * 86_400_000).toISOString(),
      }],
      components: [{
        key: "materials",
        label: `${order.productName}, ${order.quantity.toLocaleString("en-IN")} ${unitLabel(order.unit)} at NPR ${input.unitPrice.toLocaleString("en-IN")} per ${unitLabel(order.unit)}`,
        amount: total,
      }],
    };
    quotations.unshift(quotation);
    order.status = "quotation_received";
    order.total = total;
    return structuredClone(quotation);
  },

  async updateStock(input) {
    await delay();
    const product = products.find((p) => p.id === input.productId) ?? invalid("Choose a product.");
    if (!STOCK.includes(input.availability)) invalid("Choose a valid stock level.");
    product.availability = input.availability;
    return { ...product };
  },

  async reportLocation(input) {
    await delay(80);
    const at = Date.parse(input.at);
    if (!input.vehicleId?.trim() || !input.deliveryId?.trim() || !input.driverId?.trim()) invalid("Location needs a vehicle, driver and delivery.");
    if (!Number.isFinite(input.lat) || Math.abs(input.lat) > 90 || !Number.isFinite(input.lng) || Math.abs(input.lng) > 180) invalid("Location is outside the map.");
    if (!Number.isFinite(input.accuracy) || input.accuracy < 0) invalid("Location accuracy is missing.");
    if (!Number.isFinite(at) || at > Date.now() + 60_000) invalid("Location time is invalid.");
    const fix: VehiclePosition = {
      vehicleId: input.vehicleId,
      driverId: input.driverId,
      deliveryId: input.deliveryId,
      lat: input.lat,
      lng: input.lng,
      accuracy: input.accuracy,
      speedKmh: Number.isFinite(input.speedKmh) ? input.speedKmh : null,
      heading: Number.isFinite(input.heading) ? input.heading : null,
      at: new Date(at).toISOString(),
    };
    const all = readPositions();
    if (all[fix.vehicleId] && Date.parse(all[fix.vehicleId].at) > at) return all[fix.vehicleId];
    all[fix.vehicleId] = fix;
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(all));
    return fix;
  },
  async listVehiclePositions() {
    await delay(80);
    return Object.values(readPositions());
  },
  async getSettings() {
    await delay(160);
    return { ...settings };
  },

  async updateSettings(input) {
    await delay();
    const email = text(input.supportEmail, "Support email").toLowerCase();
    if (!EMAIL.test(email)) invalid("Enter a valid support email.");
    if (!PHONE.test(input.supportPhone)) invalid("Support phone must be exactly 10 digits.");
    Object.assign(settings, {
      ...input,
      companyName: text(input.companyName, "Company name", 80),
      supportEmail: email,
      quotationValidityDays: int(input.quotationValidityDays, "Quotation validity", 1, 30),
      roadReportExpiryDays: int(input.roadReportExpiryDays, "Road report expiry", 1, 90),
    });
    return { ...settings };
  },
};
