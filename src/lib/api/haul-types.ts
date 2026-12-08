import type {
  Customer,
  Delivery,
  DeliveryEvent,
  DeliveryLeg,
  DeliveryLegStatus,
  Factory,
  Inquiry,
  MapLocation,
  Order,
  OrderItem,
  Passability,
  Priority,
  PricingConfig,
  Project,
  RoadCondition,
  RoadSegment,
  RoutePlan,
  RoutePlanRequest,
  SharedLoadPlan,
  TransferPoint,
  VehicleCategory,
  VehicleCategoryCode,
} from "@/lib/network/types";

export interface NetworkSnapshot {
  locations: MapLocation[];
  segments: RoadSegment[];
  transfer_points: TransferPoint[];
  categories: VehicleCategory[];
  factories: Factory[];
  projects: Project[];
  customers: Customer[];
}

export type PricingOverrides = Partial<
  Pick<PricingConfig, "fuel_price_npr" | "margin_percent" | "driver_allowance_per_day_npr" | "misc_percent">
>;

export interface PlanInput extends RoutePlanRequest {
  pricing_overrides?: PricingOverrides;
}

export type PricingUpdate = Partial<Omit<PricingConfig, "id" | "updated_at">>;

export type NewCategory = Omit<VehicleCategory, "id" | "code" | "sort_order">;
export type CategoryUpdate = Partial<Omit<VehicleCategory, "id" | "code" | "wheel_count" | "sort_order">> & { id: string };

export interface HaulOrder extends Order {
  items: OrderItem[];
  customer_name: string;
  project_name: string;
  factory_name: string;
  delivery_id: string | null;
}

export interface NewHaulOrder {
  customer_id: string;
  project_id: string;
  factory_id: string;
  material: string;
  weight_kg: number;
  priority: Priority;
  expected_delivery_date: string | null;
  notes: string | null;
}

export interface NewInquiry {
  customer_id: string;
  project_id: string | null;
  factory_id: string | null;
  material: string;
  weight_kg: number;
  needed_by: string | null;
  notes: string | null;
}

export interface InquiryReply {
  id: string;
  status: "quoted" | "accepted" | "declined";
  response_note: string | null;
}

export interface ClientBookRow {
  customer: Customer;
  projects: Project[];
  order_count: number;
  open_order_count: number;
  delivery_count: number;
  active_delivery_count: number;
  tonnes_ordered: number;
  tonnes_in_transit: number;
  billed_npr: number;
  open_inquiry_count: number;
  last_order_at: string | null;
}

export interface HaulDelivery extends Delivery {
  legs: DeliveryLeg[];
  order_number: string;
  customer_name: string;
  project_name: string;
  total_weight_kg: number;
}

export interface HaulDeliveryDetail extends HaulDelivery {
  events: DeliveryEvent[];
  vehicles: Record<string, { registration_number: string; driver_name: string | null }>;
}

export interface NewHaulDelivery {
  order_id: string;
  forced_transfer_location_ids?: string[];
  vehicle_overrides?: Record<string, VehicleCategoryCode>;
}

export interface LegAdvance {
  delivery_id: string;
  leg_sequence: number;
  leg_status: DeliveryLegStatus;
}

export interface DelayReport {
  delivery_id: string;
  note: string;
}

export interface Replan {
  delivery_id: string;
  forced_transfer_location_ids?: string[];
  vehicle_overrides?: Record<string, VehicleCategoryCode>;
}

export interface NewRoadSegment {
  name: string;
  highway_ref: string | null;
  from_location_id: string;
  to_location_id: string;
  distance_km: number;
  road_condition: RoadCondition;
  passability: Passability;
  max_vehicle_category: VehicleCategoryCode;
  road_width_m: number;
  gradient_percent: number;
  bridge_max_tonnes: number | null;
  hazards: string[];
  surveyor_notes: string | null;
}

export interface NewTransferPoint {
  name: string;
  location_id: string;
  supported_categories: VehicleCategoryCode[];
  has_crane: boolean;
  yard_area_sqm: number | null;
  operating_hours: string | null;
  notes: string | null;
}

/** Closing or reopening a road. A blocked road has both condition and traffic set to blocked. */
export interface SegmentStatus {
  id: string;
  road_condition: RoadCondition;
  passability: Passability;
  hazards: string[];
}

export interface HaulApi {
  getNetwork(): Promise<NetworkSnapshot>;
  createSegment(input: NewRoadSegment): Promise<RoadSegment>;
  updateSegment(input: SegmentStatus): Promise<RoadSegment>;
  createTransferPoint(input: NewTransferPoint): Promise<TransferPoint>;
  planRoute(input: PlanInput): Promise<RoutePlan>;

  getPricing(): Promise<PricingConfig>;
  updatePricing(input: PricingUpdate): Promise<PricingConfig>;
  updateCategory(input: CategoryUpdate): Promise<VehicleCategory>;
  createCategory(input: NewCategory): Promise<VehicleCategory>;

  listInquiries(): Promise<Inquiry[]>;
  createInquiry(input: NewInquiry): Promise<Inquiry>;
  replyInquiry(input: InquiryReply): Promise<Inquiry>;
  convertInquiry(id: string): Promise<{ inquiry: Inquiry; order: Order }>;

  listOrders(): Promise<HaulOrder[]>;
  createOrder(input: NewHaulOrder): Promise<HaulOrder>;
  deleteOrder(id: string): Promise<{ id: string }>;
  listClients(): Promise<ClientBookRow[]>;

  listDeliveries(): Promise<HaulDelivery[]>;
  getDelivery(id: string): Promise<HaulDeliveryDetail | null>;
  createDelivery(input: NewHaulDelivery): Promise<HaulDelivery>;
  advanceLeg(input: LegAdvance): Promise<HaulDelivery>;
  reportDelay(input: DelayReport): Promise<HaulDelivery>;
  replan(input: Replan): Promise<HaulDelivery>;

  sharedLoad(orderIds: [string, string]): Promise<SharedLoadPlan>;
  bookSharedLoad(orderIds: [string, string]): Promise<HaulDelivery[]>;
}
