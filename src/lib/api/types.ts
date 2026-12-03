import type {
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
}
