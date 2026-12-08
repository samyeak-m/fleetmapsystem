import type {
  IssueCategory,
  Passability,
  Priority,
  RoadCondition,
  Severity,
  VehicleCategoryCode,
  VehicleStatus,
  DeliveryStatus,
  OrderStatus,
  VerificationStatus,
} from './types';

/** Brand palette - kept here so web and mobile stay in step. */
export const BRAND = {
  navy: '#142B45',
  navyDeep: '#0D1D30',
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  bg: '#F5F7FA',
  white: '#FFFFFF',
  border: '#E2E8F0',
  text: '#142B45',
  textMuted: '#64748B',
  good: '#16A34A',
  caution: '#F59E0B',
  difficult: '#EA580C',
  blocked: '#DC2626',
} as const;

export const CONDITION_COLOR: Record<RoadCondition, string> = {
  good: BRAND.good,
  caution: BRAND.caution,
  difficult: BRAND.difficult,
  blocked: BRAND.blocked,
};

export const CONDITION_LABEL: Record<RoadCondition, string> = {
  good: 'Good',
  caution: 'Caution',
  difficult: 'Difficult',
  blocked: 'Blocked',
};

export const CONDITION_ORDER: RoadCondition[] = ['good', 'caution', 'difficult', 'blocked'];

export const PASSABILITY_LABEL: Record<Passability, string> = {
  open: 'Open',
  restricted: 'Restricted',
  blocked: 'Blocked',
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const SEVERITY_COLOR: Record<Severity, string> = {
  low: BRAND.good,
  medium: BRAND.caution,
  high: BRAND.difficult,
  critical: BRAND.blocked,
};

export const ISSUE_CATEGORY_LABEL: Record<IssueCategory, string> = {
  landslide: 'Landslide',
  road_blocked: 'Road blocked',
  bridge_damage: 'Bridge damage',
  bridge_weight_restriction: 'Bridge weight restriction',
  sharp_turn: 'Sharp turn',
  narrow_road: 'Narrow road',
  construction: 'Construction',
  flooding: 'Flooding',
  poor_surface: 'Poor surface',
  vehicle_restriction: 'Vehicle restriction',
  other: 'Other',
};

export const ISSUE_CATEGORIES = Object.keys(ISSUE_CATEGORY_LABEL) as IssueCategory[];

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  pending: 'Pending',
  verified: 'Verified',
  rejected: 'Rejected',
  resolved: 'Resolved',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  route_planning: 'Route planning',
  assigned: 'Assigned',
  in_transit: 'In transit',
  delivered: 'Delivered',
  delayed: 'Delayed',
};

export const ORDER_STATUSES = Object.keys(ORDER_STATUS_LABEL) as OrderStatus[];

export const DELIVERY_STATUS_LABEL: Record<DeliveryStatus, string> = {
  pending: 'Pending',
  loading: 'Loading',
  in_transit: 'In transit',
  at_transfer_point: 'At transfer point',
  transferring: 'Transferring cargo',
  delivered: 'Delivered',
  delayed: 'Delayed',
};

export const VEHICLE_STATUS_LABEL: Record<VehicleStatus, string> = {
  available: 'Available',
  assigned: 'Assigned',
  on_route: 'On route',
  at_transfer_point: 'At transfer point',
  maintenance: 'Maintenance',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  standard: 'Standard',
  high: 'High',
  critical: 'Critical',
};

/** Higher = larger class. Used for ranking restrictions. */
export const CATEGORY_RANK: Record<VehicleCategoryCode, number> = {
  T22: 5,
  T18: 4,
  T10: 3,
  T6: 2,
  T4: 1,
};

export const CATEGORY_CODES: VehicleCategoryCode[] = ['T22', 'T18', 'T10', 'T6', 'T4'];

export const CATEGORY_SHORT_LABEL: Record<VehicleCategoryCode, string> = {
  T22: '22-wheel',
  T18: '18-wheel',
  T10: '10-wheel',
  T6: '6-wheel',
  T4: '4-wheel',
};

/**
 * Keeps the three class tables above in step with the classes that exist, largest first.
 * ponytail: module-level registry so every reader stays a plain lookup; move to a context if classes ever differ per tenant.
 */
export function syncCategories(categories: { code: VehicleCategoryCode; wheel_count: number }[]) {
  const sorted = [...categories].sort((a, b) => b.wheel_count - a.wheel_count);
  CATEGORY_CODES.splice(0, CATEGORY_CODES.length, ...sorted.map((c) => c.code));
  for (const k of Object.keys(CATEGORY_RANK) as VehicleCategoryCode[]) delete CATEGORY_RANK[k];
  sorted.forEach((c, i) => {
    CATEGORY_RANK[c.code] = sorted.length - i;
    CATEGORY_SHORT_LABEL[c.code] = `${c.wheel_count}-wheel`;
  });
}

/** Average speed in km/h by road condition before the category speed factor. */
export const BASE_SPEED_KPH: Record<RoadCondition, number> = {
  good: 42,
  caution: 30,
  difficult: 18,
  blocked: 0,
};

/** Hours allowed for loading at origin and unloading at destination. */
export const LOADING_HOURS = 2.5;
/** Hours allowed for a cargo transfer between trucks. */
export const TRANSFER_HANDLING_HOURS = 2;

export const DEMO_DATA_NOTE =
  'Road conditions, restrictions and survey notes in this build are illustrative demo data, not verified live road information.';

export const DEMO_MODE_NOTE =
  'The API is running on its in-process DEMO store. Data is seeded in memory and is lost when the server restarts. Set DATABASE_URL to a PostgreSQL/PostGIS server for real persistence.';

export const POSTGRES_MODE_NOTE =
  'Connected to the PostgreSQL + PostGIS backend. Changes are persisted and broadcast over Socket.IO.';

export const hazardLabel = (h: string) => {
  const t = h.replace(/[_-]+/g, " ").trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
