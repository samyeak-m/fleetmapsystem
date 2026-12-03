import type { Api, DeliveryRequest, ProductQuery } from "@/lib/api/types";
import { request } from "@/lib/api/http-client";
import type {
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
};
