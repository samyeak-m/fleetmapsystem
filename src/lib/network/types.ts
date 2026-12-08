/* ---------------------------------------------------------------------------
 * HimalRoute - shared domain types (used by apps/api, apps/web, apps/mobile)
 * ------------------------------------------------------------------------- */

/** Road condition grading used for map colour coding. */
export type RoadCondition = 'good' | 'caution' | 'difficult' | 'blocked';

/** Whether traffic can physically use the segment right now. */
export type Passability = 'open' | 'restricted' | 'blocked';

/** Vehicle category codes. Rank order is T22 (largest) .. T4 (smallest). */
/** `T` plus the wheel count, e.g. T22. Larger wheel count = larger class. */
export type VehicleCategoryCode = `T${number}`;

export type OrderStatus =
  | 'pending'
  | 'route_planning'
  | 'assigned'
  | 'in_transit'
  | 'delivered'
  | 'delayed';

export type DeliveryStatus =
  | 'pending'
  | 'loading'
  | 'in_transit'
  | 'at_transfer_point'
  | 'transferring'
  | 'delivered'
  | 'delayed';

export type DeliveryLegStatus =
  | 'pending'
  | 'loading'
  | 'in_transit'
  | 'arrived'
  | 'transferred'
  | 'completed';

export type VehicleStatus =
  | 'available'
  | 'assigned'
  | 'on_route'
  | 'at_transfer_point'
  | 'maintenance';

export type Priority = 'standard' | 'high' | 'critical';

export type IssueCategory =
  | 'landslide'
  | 'road_blocked'
  | 'bridge_damage'
  | 'bridge_weight_restriction'
  | 'sharp_turn'
  | 'narrow_road'
  | 'construction'
  | 'flooding'
  | 'poor_surface'
  | 'vehicle_restriction'
  | 'other';

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'resolved';

export type LocationKind =
  | 'city'
  | 'junction'
  | 'factory'
  | 'project'
  | 'transfer'
  | 'checkpoint';

export type ReporterRole = 'surveyor' | 'driver' | 'call_center';

/* ------------------------------ users and auth ---------------------------- */

/**
 * Roles are enforced server side. The MVP ships with authentication disabled
 * (AUTH_ENABLED=false), in which case the API treats every caller as an
 * operations-desk admin and the clients open straight into the dashboard.
 */
export type UserRole = 'admin' | 'dispatcher' | 'surveyor' | 'driver' | 'viewer';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface AuthSession {
  token: string;
  expires_at: string;
  user: User;
}

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Administrator',
  dispatcher: 'Dispatcher',
  surveyor: 'Road surveyor',
  driver: 'Truck driver',
  viewer: 'Viewer',
};

/** Roles allowed to change operational data. */
export const WRITE_ROLES: UserRole[] = ['admin', 'dispatcher'];
/** Roles allowed to file field reports and push positions. */
export const FIELD_ROLES: UserRole[] = ['admin', 'dispatcher', 'surveyor', 'driver'];

export interface Customer {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  customer_id: string;
  name: string;
  location_name: string;
  district: string | null;
  latitude: number;
  longitude: number;
  project_type: string | null;
  location_id: string | null;
  created_at: string;
}

export interface Factory {
  id: string;
  name: string;
  address: string | null;
  district: string | null;
  latitude: number;
  longitude: number;
  materials: string[];
  location_id: string | null;
  created_at: string;
}

/** A node in the road network graph (town, junction, yard, site). */
export interface MapLocation {
  id: string;
  name: string;
  district: string | null;
  kind: LocationKind;
  latitude: number;
  longitude: number;
  elevation_m: number | null;
}

export interface VehicleCategory {
  id: string;
  code: VehicleCategoryCode;
  name: string;
  wheel_count: number;
  /** Maximum cargo payload in kg. */
  max_payload_kg: number;
  /** Unladen weight in tonnes - used for bridge gross-weight checks. */
  tare_tonnes: number;
  width_m: number;
  height_m: number;
  length_m: number;
  turning_radius_m: number;
  /** Load on the heaviest axle when fully laden, tonnes. */
  axle_load_tonnes: number;
  /** Litres / 100 km, laden. */
  fuel_consumption_l_per_100km: number;
  /** Operating cost per km excluding fuel and driver (tyres, maintenance, depreciation). */
  base_operating_cost_per_km: number;
  /** Steepest sustained gradient the category can climb loaded, in percent. */
  max_gradient_percent: number;
  /** Safety clearance added to vehicle width when checking road width. */
  required_clearance_m: number;
  /** Relative speed factor on mountain roads (bigger trucks are slower). */
  speed_factor: number;
  sort_order: number;
}

export interface Vehicle {
  id: string;
  registration_number: string;
  category_code: VehicleCategoryCode;
  driver_name: string | null;
  driver_phone: string | null;
  status: VehicleStatus;
  current_location_name: string | null;
  latitude: number | null;
  longitude: number | null;
  last_location_update: string | null;
  assigned_delivery_id: string | null;
  odometer_km: number | null;
  notes: string | null;
  created_at: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  highway_ref: string | null;
  from_location_id: string;
  to_location_id: string;
  start_latitude: number;
  start_longitude: number;
  end_latitude: number;
  end_longitude: number;
  /** Road alignment as [lat, lng] pairs, for map drawing. */
  geometry: [number, number][];
  /**
   * osm_routed: the line follows the real road, from an OSM routing engine.
   * approximate: the road is not mapped, so this is an indicative corridor.
   */
  geometry_source: 'osm_routed' | 'approximate';
  distance_km: number;
  surface: string | null;
  road_condition: RoadCondition;
  road_width_m: number;
  max_vehicle_category: VehicleCategoryCode;
  bridge_restriction: string | null;
  /** Lowest bridge rating on the segment, gross tonnes. */
  bridge_max_tonnes: number | null;
  max_axle_load_tonnes: number | null;
  max_height_m: number | null;
  gradient_percent: number;
  /** Tightest hairpin radius on the segment, metres. */
  min_turning_radius_m: number | null;
  passability: Passability;
  hazards: string[];
  surveyor_notes: string | null;
  last_surveyed_at: string | null;
  data_source: 'demo_seed' | 'field_survey' | 'call_center';
  updated_at?: string;
}

export interface TransferPoint {
  id: string;
  name: string;
  location_id: string;
  latitude: number;
  longitude: number;
  /** Categories that can physically enter and be loaded at this yard. */
  supported_categories: VehicleCategoryCode[];
  has_crane: boolean;
  yard_area_sqm: number | null;
  operating_hours: string | null;
  notes: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  material_name: string;
  quantity: number;
  unit: string;
  weight_kg: number;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  project_id: string;
  factory_id: string;
  status: OrderStatus;
  priority: Priority;
  expected_delivery_date: string | null;
  total_weight_kg: number;
  notes: string | null;
  created_at: string;
  items?: OrderItem[];
}

export interface Delivery {
  id: string;
  delivery_number: string;
  order_id: string;
  status: DeliveryStatus;
  estimated_cost_npr: number | null;
  quoted_price_npr: number | null;
  estimated_arrival: string | null;
  progress_percent: number;
  current_leg_sequence: number | null;
  route_plan: RoutePlan | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryLeg {
  id: string;
  delivery_id: string;
  sequence_number: number;
  vehicle_id: string | null;
  category_code: VehicleCategoryCode;
  start_location_id: string;
  start_location_name: string;
  end_location_id: string;
  end_location_name: string;
  distance_km: number;
  cargo_weight_kg: number;
  trips_required: number;
  estimated_hours: number;
  estimated_cost_npr: number;
  is_transfer_end: boolean;
  transfer_point_id: string | null;
  transfer_point_name: string | null;
  status: DeliveryLegStatus;
  started_at: string | null;
  completed_at: string | null;
}

export interface DeliveryEvent {
  id: string;
  delivery_id: string;
  leg_sequence: number | null;
  event_type: string;
  description: string;
  actor: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface RoadReport {
  id: string;
  road_segment_id: string | null;
  road_name: string;
  reporter_role: ReporterRole;
  surveyor_name: string;
  issue_category: IssueCategory;
  severity: Severity;
  passability: Passability;
  /** Largest category still allowed through, or null for "no vehicles". */
  vehicle_restriction: VehicleCategoryCode | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  photo_url: string | null;
  verification_status: VerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  bridge_max_tonnes: number | null;
  created_at: string;
}

export interface GpsLocation {
  id: string;
  user_type: 'driver' | 'surveyor';
  user_name: string | null;
  vehicle_id: string | null;
  delivery_id: string | null;
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  speed_kph: number | null;
  /** false when the point came from the simulator rather than a real device. */
  is_real_gps: boolean;
  recorded_at: string;
}

export interface PricingConfig {
  id: string;
  fuel_price_npr: number;
  driver_allowance_per_day_npr: number;
  helper_allowance_per_day_npr: number;
  working_hours_per_day: number;
  loading_per_tonne_npr: number;
  unloading_per_tonne_npr: number;
  transfer_handling_per_tonne_npr: number;
  transfer_fixed_npr: number;
  toll_per_leg_npr: number;
  misc_percent: number;
  margin_percent: number;
  surcharge_good_percent: number;
  surcharge_caution_percent: number;
  surcharge_difficult_percent: number;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  entity_type: string;
  entity_id: string | null;
  action: string;
  description: string;
  actor: string | null;
  created_at: string;
}

/* --------------------------- route engine types -------------------------- */

export interface CompatibilityFailure {
  rule:
    | 'passability'
    | 'category_cap'
    | 'payload'
    | 'road_width'
    | 'bridge_weight'
    | 'axle_load'
    | 'height'
    | 'gradient'
    | 'turning_radius';
  message: string;
}

export interface SegmentCompatibility {
  segment_id: string;
  category_code: VehicleCategoryCode;
  compatible: boolean;
  failures: CompatibilityFailure[];
  trips_required: number;
}

/** One traversed segment, oriented in the direction of travel. */
export interface RouteStep {
  segment: RoadSegment;
  from_location_id: string;
  to_location_id: string;
  reversed: boolean;
}

export interface RouteTransfer {
  after_leg_sequence: number;
  location_id: string;
  location_name: string;
  transfer_point_id: string | null;
  transfer_point_name: string | null;
  from_category: VehicleCategoryCode;
  to_category: VehicleCategoryCode;
  reason: string;
  /** true when no suitable yard exists in the dataset - operations must review. */
  needs_manual_review: boolean;
  is_manual_override: boolean;
  latitude: number;
  longitude: number;
  handling_hours: number;
}

export interface RouteLeg {
  sequence: number;
  category_code: VehicleCategoryCode;
  category_name: string;
  from_location_id: string;
  from_location_name: string;
  to_location_id: string;
  to_location_name: string;
  distance_km: number;
  segment_ids: string[];
  worst_condition: RoadCondition;
  conditions: Record<RoadCondition, number>;
  cargo_weight_kg: number;
  trips_required: number;
  estimated_hours: number;
  /** Set when the operator overrode the engine with an unsuitable vehicle. */
  warnings: string[];
  is_manual_vehicle: boolean;
  cost: LegCost | null;
}

export interface CostLine {
  key: string;
  label: string;
  amount_npr: number;
}

export interface LegCost {
  sequence: number;
  lines: CostLine[];
  total_npr: number;
}

export interface CostBreakdown {
  lines: CostLine[];
  subtotal_npr: number;
  misc_npr: number;
  cost_subtotal_npr: number;
  margin_npr: number;
  final_price_npr: number;
  price_per_tonne_npr: number;
  cost_per_km_npr: number;
  margin_percent: number;
  per_leg: LegCost[];
  currency: 'NPR';
}

export interface RoutePlanRequest {
  factory_id?: string;
  project_id?: string;
  from_location_id: string;
  to_location_id: string;
  cargo_weight_kg: number;
  /** Operator-forced transfer nodes, in addition to engine-chosen ones. */
  forced_transfer_location_ids?: string[];
  /** Operator vehicle overrides, keyed by leg sequence (1-based). */
  vehicle_overrides?: Record<string, VehicleCategoryCode>;
}

export interface RoutePlan {
  request: RoutePlanRequest;
  feasible: boolean;
  /** Reasons the plan cannot be executed as-is. */
  blockers: string[];
  needs_manual_review: boolean;
  review_reasons: string[];
  from_location: MapLocation | null;
  to_location: MapLocation | null;
  steps: RouteStep[];
  legs: RouteLeg[];
  transfers: RouteTransfer[];
  total_distance_km: number;
  total_hours: number;
  cargo_weight_kg: number;
  compatibility: SegmentCompatibility[];
  cost: CostBreakdown | null;
  /** Always true in this MVP: road attributes are illustrative demo data. */
  uses_demo_road_data: boolean;
  generated_at: string;
}

/* ------------------------------ api envelope ----------------------------- */

export type DataMode = 'postgres' | 'demo';

export interface ApiMeta {
  data_mode: DataMode;
  /** Human readable note shown in the UI when running on demo data. */
  data_mode_note: string;
  server_time: string;
}

export interface ApiResponse<T> {
  data: T;
  meta: ApiMeta;
}

export interface DashboardSummary {
  active_deliveries: number;
  pending_orders: number;
  trucks_on_route: number;
  open_road_alerts: number;
  deliveries_this_month: number;
  estimated_logistics_cost_npr: number;
  vehicle_distribution: { category_code: VehicleCategoryCode; name: string; count: number }[];
  cost_trend: { month: string; cost_npr: number; deliveries: number }[];
  attention: {
    delivery_id: string;
    delivery_number: string;
    customer: string;
    reason: string;
    status: DeliveryStatus;
  }[];
}

/* ------------------------------ socket events ---------------------------- */

export interface ServerEvents {
  'road_report:created': RoadReport;
  'road_report:updated': RoadReport;
  'road_segment:updated': RoadSegment;
  'gps:update': GpsLocation;
  'vehicle:updated': Vehicle;
  'delivery:updated': Delivery;
  'delivery_leg:updated': DeliveryLeg;
  'delivery_event:created': DeliveryEvent;
  'order:updated': Order;
  'inquiry:created': Inquiry;
  'inquiry:updated': Inquiry;
  'pricing_config:updated': PricingConfig;
  'activity:created': ActivityLog;
}

export type ServerEventName = keyof ServerEvents;

/* -------------------------------- inquiries ------------------------------ */

export type InquiryStatus = 'new' | 'quoted' | 'accepted' | 'declined' | 'converted';

export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = {
  new: 'New',
  quoted: 'Quoted',
  accepted: 'Accepted',
  declined: 'Declined',
  converted: 'Converted to order',
};

/**
 * A customer asking what a shipment would cost and when it could run. The
 * estimate on it is produced by the same route and pricing engines the
 * operations desk uses, but it is indicative: nothing is reserved, no truck is
 * held and the desk still prices the real job.
 */
export interface Inquiry {
  id: string;
  inquiry_number: string;
  customer_id: string;
  customer_name: string;
  project_id: string | null;
  project_name: string | null;
  factory_id: string | null;
  factory_name: string | null;
  material: string;
  weight_kg: number;
  needed_by: string | null;
  notes: string | null;
  status: InquiryStatus;
  /** Indicative price, recomputed by the engine when the inquiry is filed. */
  estimate: InquiryEstimate | null;
  /** Set when the desk turns the inquiry into a real order. */
  order_id: string | null;
  response_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface InquiryEstimate {
  feasible: boolean;
  distance_km: number;
  total_hours: number;
  truck_legs: number;
  transfers: number;
  truck_chain: VehicleCategoryCode[];
  price_npr: number;
  price_per_tonne_npr: number;
  /** The completed order this estimate was anchored to, when there was one. */
  based_on_order_number: string | null;
  blockers: string[];
  generated_at: string;
}

/* ------------------------------- shared loads ---------------------------- */

/** One customer's cargo on a shared truck. */
export interface SharedLoadParty {
  order_id: string | null;
  order_number: string | null;
  customer_id: string;
  customer_name: string;
  from_location_id: string;
  to_location_id: string;
  to_location_name: string;
  cargo_weight_kg: number;
}

export interface SharedLoadShare {
  customer_id: string;
  customer_name: string;
  order_number: string | null;
  cargo_weight_kg: number;
  weight_share_percent: number;
  /** Their slice of the stretch both loads ride together, split by weight. */
  shared_leg_npr: number;
  /** The run from the split point to their own site, theirs alone. */
  own_leg_npr: number;
  total_npr: number;
  /** What the same cargo costs when it travels on its own truck. */
  alone_npr: number;
  saving_npr: number;
  saving_percent: number;
}

/**
 * Two customers' cargo on one truck for the stretch their routes have in
 * common, then a truck each from the point where the routes part.
 */
export interface SharedLoadPlan {
  feasible: boolean;
  blockers: string[];
  notes: string[];
  parties: SharedLoadParty[];
  combined_weight_kg: number;
  from_location_id: string | null;
  from_location_name: string | null;
  /** Where the two routes part and the cargo is split between trucks. */
  split_location_id: string | null;
  split_location_name: string | null;
  shared_distance_km: number;
  /** The handover at the split, charged once and shared by weight. */
  split_handling_npr: number;
  /** The run both loads ride together. Null when nothing can be shared. */
  shared_plan: RoutePlan | null;
  /**
   * One onward run per customer, from the split point to their site. `plan` is
   * null for a customer whose own site *is* the split point: their cargo comes
   * off there and has nothing further to travel.
   */
  onward_plans: {
    customer_id: string;
    customer_name: string;
    drops_at_split: boolean;
    plan: RoutePlan | null;
  }[];
  shares: SharedLoadShare[];
  total_npr: number;
  alone_total_npr: number;
  saving_npr: number;
  saving_percent: number;
  /** Truck-runs saved on the shared stretch against sending two trucks. */
  trips_saved: number;
  generated_at: string;
}

export interface SharedLoadRequest {
  order_ids: [string, string];
}
