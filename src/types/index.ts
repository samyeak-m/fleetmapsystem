/** Shared domain types. Monetary values are numbers in NPR (backend will send decimal strings;
 *  the adapter normalizes). Measurements are metric. Timestamps are ISO (UTC). */

export type Role =
  | "buyer"
  | "supplier"
  | "transport"
  | "dispatcher"
  | "admin"
  | "driver";

export type Unit =
  | "piece"
  | "kg"
  | "tonne"
  | "m3"
  | "bag"
  | "trip"
  | "hour"
  | "day"
  | "month";

export type ProductKind = "material" | "machinery";

export interface Category {
  id: string;
  name: string;
  slug: string;
  kind: ProductKind;
  productCount: number;
  image?: string;
}

export interface Supplier {
  id: string;
  name: string;
  slug: string;
  district: string;
  verified: boolean;
  rating: number | null;
  categories: string[];
  productCount: number;
  about?: string;
  image?: string;
  logo?: string;
}

export interface SpecRow {
  label: string;
  value: string | null; // null = unknown (never shown as a pass/safe value)
}

export interface Warehouse {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  supplierId: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  kind: ProductKind;
  categoryId: string;
  categoryName: string;
  supplierId: string;
  supplierName: string;
  supplierVerified: boolean;
  warehouseId: string;
  warehouseName: string;
  district: string;
  price: number | null;
  unit: Unit;
  availability: "in_stock" | "low_stock" | "made_to_order" | "out_of_stock";
  minOrderQty: number;
  image: string;
  shortDescription: string;
  description?: string;
  specs: SpecRow[];
  densityKgM3?: number | null; // only when known — never convert volume→weight without this
  rentalOrSale?: "rental" | "sale" | "both";
}

export type VehicleType =
  | "motorcycle"
  | "three_wheeler"
  | "pickup"
  | "mini_truck"
  | "light_truck"
  | "medium_truck"
  | "heavy_truck"
  | "tipper"
  | "tractor"
  | "trailer"
  | "crane_truck"
  | "machinery_carrier";

export type VehicleAvailability =
  | "available"
  | "reserved"
  | "assigned"
  | "on_delivery"
  | "under_maintenance"
  | "inactive";

export interface Vehicle {
  id: string;
  registration: string;
  type: VehicleType;
  typeLabel: string;
  make: string;
  model: string;
  providerName: string;
  maxPayloadKg: number;
  grossWeightKg: number | null;
  lengthM: number | null;
  widthM: number | null;
  heightM: number | null;
  groundClearanceM: number | null;
  loadedFuelPer100: number | null; // L/100km
  emptyFuelPer100: number | null;
  availability: VehicleAvailability;
  verified: boolean;
}

export type CheckStatus = "passed" | "warning" | "unknown" | "failed";
export type SuitabilityVerdict = "feasible" | "warning" | "not_feasible";

export interface SuitabilityCheck {
  key: string;
  label: string;
  status: CheckStatus;
  explanation: string;
}

export interface SuitabilityResult {
  verdict: SuitabilityVerdict;
  checks: SuitabilityCheck[];
  evaluatedAt: string;
  rulesVersion: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

/** The last fix a driver's phone reported for a vehicle. */
export interface VehiclePosition {
  vehicleId: string;
  driverId: string;
  /** Order code or haulage delivery number the truck is working on. */
  deliveryId: string;
  lat: number;
  lng: number;
  accuracy: number;
  speedKmh: number | null;
  heading: number | null;
  at: string;
}

export interface RouteResult {
  id: string;
  geometry: GeoJSON.LineString;
  distanceKm: number;
  durationMin: number;
  warnings: string[];
  source: string;
  calculatedAt: string;
  roadConditionSnapshotId: string;
}

export interface CostComponent {
  key: string;
  label: string;
  amount: number;
  note?: string;
}

export type PriceKind =
  | "internal_estimate"
  | "provider_quote"
  | "customer_estimate"
  | "confirmed";

export interface DeliveryEstimate {
  id: string;
  vehicleId: string;
  vehicleLabel: string;
  priceKind: PriceKind;
  returnTrip: boolean;
  components: CostComponent[];
  total: number;
  currency: "NPR";
  suitability: SuitabilityResult;
  distanceKm: number;
  durationMin: number;
  trips: number;
  remainingCapacityKg: number | null;
  snapshot: {
    formulaVersion: string;
    fuelRateVersion: string;
    vehicleProfileVersion: string;
    operationalRateVersion: string;
    calculatedAt: string;
  };
}

export type RateType =
  | "fuel"
  | "driver_wage"
  | "helper_wage"
  | "vehicle_rate"
  | "toll"
  | "permit"
  | "loading"
  | "unloading"
  | "waiting"
  | "overhead"
  | "margin";

export interface Rate {
  id: string;
  type: RateType;
  label: string;
  amount: number;
  unit: string;
  currency: "NPR";
  source: string;
  effectiveStart: string;
  effectiveEnd: string | null;
  verifiedAt: string | null;
  status: "active" | "superseded";
}

export type OrderStatus =
  | "draft"
  | "enquiry_submitted"
  | "awaiting_supplier"
  | "quotation_received"
  | "awaiting_buyer_approval"
  | "confirmed"
  | "awaiting_dispatch"
  | "assigned"
  | "ready_for_pickup"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "cancelled"
  | "rejected"
  | "failed_delivery";

export interface Order {
  id: string;
  code: string;
  buyerId: string;
  productName: string;
  supplierName: string;
  quantity: number;
  unit: Unit;
  destinationDistrict: string;
  status: OrderStatus;
  total: number | null;
  createdAt: string;
  assignedVehicle?: { id: string; registration: string; typeLabel: string } | null;
  driverName?: string | null;
  finishedAt?: string | null;
}

export interface QuotationVersion {
  version: number;
  total: number;
  createdAt: string;
  status: "draft" | "sent" | "accepted" | "rejected" | "superseded";
  validUntil: string;
}

export interface Quotation {
  id: string;
  code: string;
  buyerId: string;
  productName: string;
  quantity: number;
  unit: Unit;
  destinationDistrict: string;
  currentVersion: number;
  versions: QuotationVersion[];
  components: CostComponent[];
  /** Null on a supplier's materials quotation, which carries no delivery leg. */
  distanceKm: number | null;
  durationMin: number | null;
  warnings: string[];
}

export interface RoadConditionReport {
  id: string;
  roadName: string;
  condition:
    | "good"
    | "fair"
    | "poor"
    | "very_poor"
    | "damaged"
    | "flooded"
    | "landslide"
    | "under_construction"
    | "temporarily_closed"
    | "blocked";
  severity: "low" | "medium" | "high";
  reporter: string;
  reportedAt: string;
  verified: boolean;
  confidence: "low" | "medium" | "high";
  validFrom: string;
  expectedExpiry: string | null;
  state: "current" | "historical" | "expired" | "active_closure" | "unverified";
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  meta?: { page?: number; perPage?: number; total?: number; [k: string]: unknown };
}

export interface Paginated<T> {
  items: T[];
  page: number;
  perPage: number;
  total: number;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

export type NewUser = Pick<PlatformUser, "name" | "email" | "role">;

export interface NewProduct {
  name: string;
  categoryId: string;
  warehouseId: string;
  price: number | null;
  unit: Unit;
  minOrderQty: number;
  availability: Product["availability"];
}

export type NewWarehouse = Pick<Warehouse, "name" | "district" | "lat" | "lng">;

export type NewVehicle = Pick<Vehicle, "registration" | "type" | "make" | "model" | "providerName" | "maxPayloadKg">;

export interface NewRoadReport {
  roadName: string;
  condition: RoadConditionReport["condition"];
  severity: RoadConditionReport["severity"];
  reporter: string;
}

export interface NewEnquiry {
  productId: string;
  quantity: number;
  destinationDistrict: string;
}

export type ValueFormat = "number" | "npr" | "km" | "percent";

export interface OverviewStat {
  key: string;
  label: string;
  value: number;
  format: ValueFormat;
  /** Signed percent change against the named previous period. No upIsGood = neutral change. */
  delta?: { pct: number; period: string; upIsGood?: boolean };
  trend?: number[];
  note?: string;
}

export interface Datum {
  label: string;
  value: number;
}

export interface Overview {
  stats: OverviewStat[];
  trend: { title: string; format: ValueFormat; kind: "area" | "column"; points: Datum[] };
  ranking?: { title: string; format: ValueFormat; items: Datum[] };
  mix?: { title: string; parts: Datum[] };
}

export interface NewCategory {
  name: string;
  kind: ProductKind;
}

export interface NewSupplier {
  name: string;
  district: string;
  about: string | null;
}

export interface NewRate {
  type: RateType;
  label: string;
  amount: number;
  unit: string;
  source: string;
}

export interface NewAssignment {
  orderId: string;
  vehicleId: string;
  driverId?: string | null;
}

export type DriverStatus = "on_duty" | "on_delivery" | "off_duty" | "on_leave";

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenceNumber: string;
  licenceExpiry: string; // YYYY-MM-DD
  status: DriverStatus;
  vehicleRegistration: string | null;
}

export type NewDriver = Pick<Driver, "name" | "phone" | "licenceNumber" | "licenceExpiry">;

export interface NewQuotation {
  orderId: string;
  unitPrice: number;
  validDays: number;
}

export interface StockUpdate {
  productId: string;
  availability: Product["availability"];
}

export interface AvailabilityUpdate {
  vehicleId: string;
  availability: VehicleAvailability;
}

export interface PlatformSettings {
  companyName: string;
  supportEmail: string;
  supportPhone: string;
  quotationValidityDays: number;
  roadReportExpiryDays: number;
  returnTripDefault: boolean;
  requireVerifiedVehicles: boolean;
  notifyByEmail: boolean;
  notifyBySms: boolean;
}
