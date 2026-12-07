import type {
  AvailabilityUpdate,
  NewQuotation,
  StockUpdate,
  Driver,
  NewDriver,
  Category,
  DeliveryEstimate,
  LatLng,
  Order,
  Paginated,
  Product,
  Quotation,
  Rate,
  RoadConditionReport,
  RouteResult,
  Supplier,
  Vehicle,
  Warehouse,
  NewEnquiry,
  NewProduct,
  NewRoadReport,
  NewUser,
  NewVehicle,
  NewWarehouse,
  Overview,
  PlatformUser,
  Role,
  NewAssignment,
  NewCategory,
  NewRate,
  NewSupplier,
  PlatformSettings,
  VehiclePosition,
} from "@/types";
import type { Cargo } from "@/lib/logistics/suitability";

export interface ProductQuery {
  q?: string;
  categoryId?: string;
  supplierId?: string;
  district?: string;
  availability?: string;
  kind?: "material" | "machinery";
  sort?: "relevance" | "price_asc" | "price_desc" | "name";
  page?: number;
  perPage?: number;
}

export interface DeliveryRequest {
  origin: LatLng;
  originLabel: string;
  destination: LatLng;
  destinationLabel: string;
  cargo: Cargo;
  returnTrip: boolean;
  vehicleIds?: string[];
  /** Points the route must pass, in order, set by a dispatcher steering around a blockage. */
  via?: LatLng[];
}

export interface DeliveryResult {
  route: RouteResult;
  estimates: DeliveryEstimate[];
}

/** The one interface both the mock and the real REST backend implement. */
export interface Api {
  listCategories(): Promise<Category[]>;
  listProducts(query: ProductQuery): Promise<Paginated<Product>>;
  getProductBySlug(slug: string): Promise<Product | null>;
  listFeaturedProducts(): Promise<Product[]>;

  listSuppliers(): Promise<Supplier[]>;
  getSupplierBySlug(slug: string): Promise<{ supplier: Supplier; products: Product[] } | null>;

  listWarehouses(): Promise<Warehouse[]>;
  listVehicles(): Promise<Vehicle[]>;
  listRates(): Promise<Rate[]>;
  listRoadConditions(): Promise<RoadConditionReport[]>;

  calculateDelivery(req: DeliveryRequest): Promise<DeliveryResult>;

  listOrders(): Promise<Order[]>;
  getOrder(code: string): Promise<Order | null>;
  listQuotations(): Promise<Quotation[]>;
  getQuotation(code: string): Promise<Quotation | null>;

  getOverview(role: Role): Promise<Overview>;
  listUsers(): Promise<PlatformUser[]>;

  createUser(input: NewUser): Promise<PlatformUser>;
  createProduct(input: NewProduct): Promise<Product>;
  createWarehouse(input: NewWarehouse): Promise<Warehouse>;
  createVehicle(input: NewVehicle): Promise<Vehicle>;
  createRoadReport(input: NewRoadReport): Promise<RoadConditionReport>;
  createEnquiry(input: NewEnquiry): Promise<Order>;
  createCategory(input: NewCategory): Promise<Category>;
  createSupplier(input: NewSupplier): Promise<Supplier>;
  createRate(input: NewRate): Promise<Rate>;
  createAssignment(input: NewAssignment): Promise<Order>;
  listDrivers(): Promise<Driver[]>;
  createDriver(input: NewDriver): Promise<Driver>;
  updateAvailability(input: AvailabilityUpdate): Promise<Vehicle>;
  sendQuotation(input: NewQuotation): Promise<Quotation>;
  updateStock(input: StockUpdate): Promise<Product>;

  getSettings(): Promise<PlatformSettings>;
  updateSettings(input: PlatformSettings): Promise<PlatformSettings>;

  reportLocation(input: VehiclePosition): Promise<VehiclePosition>;
  /** Latest fix per vehicle. */
  listVehiclePositions(): Promise<VehiclePosition[]>;
}
