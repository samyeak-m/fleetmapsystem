import type { Api, DeliveryRequest, ProductQuery } from "@/lib/api/types";
import { request } from "@/lib/api/http-client";
import type {
  VehiclePosition,
  Driver,
  Category,
  DeliveryEstimate,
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
  Overview,
  PlatformUser,
  PlatformSettings,
} from "@/types";

/** Real-backend adapter. Hits the Express `/api/v1` contracts from project.txt.
 *  Enabled with NEXT_PUBLIC_API_MODE=rest once the backend returns these shapes. */
export const restAdapter: Api = {
  listCategories: () => request<Category[]>("/categories"),
  listProducts: (q: ProductQuery) =>
    request<Paginated<Product>>("/products", {
      query: {
        q: q.q,
        category: q.categoryId,
        supplier: q.supplierId,
        district: q.district,
        kind: q.kind,
        availability: q.availability,
        sort: q.sort,
        page: q.page,
        per_page: q.perPage,
      },
    }),
  getProductBySlug: (slug) => request<Product | null>(`/products/${slug}`),
  listFeaturedProducts: () => request<Product[]>("/products", { query: { featured: "1" } }).then(
    (r) => (Array.isArray(r) ? r : (r as unknown as Paginated<Product>).items),
  ),

  listSuppliers: () => request<Supplier[]>("/suppliers"),
  getSupplierBySlug: (slug) =>
    request<{ supplier: Supplier; products: Product[] }>(`/suppliers/${slug}`),

  listWarehouses: () => request<Warehouse[]>("/warehouses"),
  listVehicles: () => request<Vehicle[]>("/vehicles"),
  listRates: () => request<Rate[]>("/pricing/rates"),
  listRoadConditions: () => request<RoadConditionReport[]>("/roads/conditions"),

  calculateDelivery: (req: DeliveryRequest) =>
    request<{ route: RouteResult; estimates: DeliveryEstimate[] }>(
      "/delivery-estimates/calculate",
      { method: "POST", body: JSON.stringify(req) },
    ),

  listOrders: () => request<Order[]>("/orders"),
  getOrder: (code) => request<Order | null>(`/orders/${code}`),
  listQuotations: () => request<Quotation[]>("/quotations"),
  getQuotation: (code) => request<Quotation | null>(`/quotations/${code}`),

  getOverview: (role) => request<Overview>("/overview", { query: { role } }),
  listUsers: () => request<PlatformUser[]>("/users"),

  createUser: (input) => request<PlatformUser>("/users", { method: "POST", body: JSON.stringify(input) }),
  createProduct: (input) => request<Product>("/products", { method: "POST", body: JSON.stringify(input) }),
  createWarehouse: (input) => request<Warehouse>("/warehouses", { method: "POST", body: JSON.stringify(input) }),
  createVehicle: (input) => request<Vehicle>("/vehicles", { method: "POST", body: JSON.stringify(input) }),
  createRoadReport: (input) =>
    request<RoadConditionReport>("/roads/conditions", { method: "POST", body: JSON.stringify(input) }),
  createEnquiry: (input) => request<Order>("/enquiries", { method: "POST", body: JSON.stringify(input) }),
  createCategory: (input) => request<Category>("/categories", { method: "POST", body: JSON.stringify(input) }),
  createSupplier: (input) => request<Supplier>("/suppliers", { method: "POST", body: JSON.stringify(input) }),
  createRate: (input) => request<Rate>("/pricing/rates", { method: "POST", body: JSON.stringify(input) }),
  createAssignment: (input) =>
    request<Order>(`/orders/${input.orderId}/assignment`, {
      method: "POST",
      body: JSON.stringify({ vehicleId: input.vehicleId, driverId: input.driverId ?? null }),
    }),
  listDrivers: () => request<Driver[]>("/drivers"),
  createDriver: (input) => request<Driver>("/drivers", { method: "POST", body: JSON.stringify(input) }),
  updateAvailability: (input) =>
    request<Vehicle>(`/vehicles/${input.vehicleId}/availability`, {
      method: "PATCH",
      body: JSON.stringify({ availability: input.availability }),
    }),
  sendQuotation: (input) =>
    request<Quotation>(`/orders/${input.orderId}/quotations`, {
      method: "POST",
      body: JSON.stringify({ unitPrice: input.unitPrice, validDays: input.validDays }),
    }),
  updateStock: (input) =>
    request<Product>(`/products/${input.productId}/availability`, {
      method: "PATCH",
      body: JSON.stringify({ availability: input.availability }),
    }),

  getSettings: () => request<PlatformSettings>("/settings"),
  updateSettings: (input) => request<PlatformSettings>("/settings", { method: "PUT", body: JSON.stringify(input) }),

  reportLocation: (input) =>
    request<VehiclePosition>("/tracking/location", { method: "POST", body: JSON.stringify(input) }),
  listVehiclePositions: () => request<VehiclePosition[]>("/tracking/vehicles"),
};
