import { request } from "@/lib/api/http-client";
import type { HaulApi } from "@/lib/api/haul-types";

const post = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });
const patch = (body: unknown) => ({ method: "PATCH", body: JSON.stringify(body) });

/** Matches the HimalRoute Express routes, mounted under /api/v1. */
export const haulRest: HaulApi = {
  getNetwork: () => request("/route/network"),
  createSegment: (input) => request("/road-segments", post(input)),
  createTransferPoint: (input) => request("/transfer-points", post(input)),
  updateSegment: ({ id, ...input }) => request(`/road-segments/${encodeURIComponent(id)}`, patch({ ...input, last_surveyed_at: new Date().toISOString() })),
  planRoute: (input) => request("/route/plan", post(input)),

  getPricing: () => request("/pricing"),
  updatePricing: (input) => request("/pricing", patch(input)),
  updateCategory: ({ id, ...input }) => request(`/vehicle-categories/${id}`, patch(input)),
  createCategory: (input) => request("/vehicle-categories", post(input)),

  listInquiries: () => request("/inquiries"),
  createInquiry: (input) => request("/inquiries", post(input)),
  replyInquiry: ({ id, ...input }) => request(`/inquiries/${id}`, patch(input)),
  convertInquiry: (id) => request(`/inquiries/${id}/convert`, post({})),

  listOrders: () => request("/orders"),
  createOrder: (input) => request("/orders", post(input)),
  deleteOrder: (id) => request(`/orders/${id}`, { method: "DELETE" }),
  listClients: () => request("/clients"),

  listDeliveries: () => request("/deliveries"),
  getDelivery: (id) => request(`/deliveries/${id}`),
  createDelivery: ({ order_id, ...plan }) => request("/deliveries", post({ order_id, route_plan_request: plan, assign_vehicles: true })),
  advanceLeg: ({ delivery_id, ...input }) => request(`/deliveries/${delivery_id}/status`, post(input)),
  reportDelay: ({ delivery_id, note }) =>
    request(`/deliveries/${delivery_id}/status`, post({ status: "delayed", event_type: "delayed", description: note })),
  replan: ({ delivery_id, ...input }) => request(`/deliveries/${delivery_id}/replan`, post(input)),

  sharedLoad: (orderIds) => request("/route/shared-load", post({ order_ids: orderIds })),
  bookSharedLoad: (orderIds) => request("/deliveries/shared", post({ order_ids: orderIds })),
};
