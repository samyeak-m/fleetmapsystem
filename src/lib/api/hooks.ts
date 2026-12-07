"use client";
import * as React from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { DeliveryRequest, ProductQuery } from "@/lib/api/types";
import type { Role, VehiclePosition } from "@/types";
import { POSITIONS_KEY } from "@/lib/api/adapters/mock.adapter";

export const qk = {
  categories: ["categories"] as const,
  products: (q: ProductQuery) => ["products", q] as const,
  product: (slug: string) => ["product", slug] as const,
  featured: ["products", "featured"] as const,
  suppliers: ["suppliers"] as const,
  supplier: (slug: string) => ["supplier", slug] as const,
  warehouses: ["warehouses"] as const,
  vehicles: ["vehicles"] as const,
  rates: ["rates"] as const,
  roadConditions: ["road-conditions"] as const,
  orders: ["orders"] as const,
  order: (code: string) => ["order", code] as const,
  quotations: ["quotations"] as const,
  quotation: (code: string) => ["quotation", code] as const,
  overview: (role: Role) => ["overview", role] as const,
  users: ["users"] as const,
  drivers: ["drivers"] as const,
  settings: ["settings"] as const,
  positions: ["vehicle-positions"] as const,
};

export const useCategories = () =>
  useQuery({ queryKey: qk.categories, queryFn: () => api.listCategories() });

export const useProducts = (q: ProductQuery) =>
  useQuery({ queryKey: qk.products(q), queryFn: () => api.listProducts(q), placeholderData: keepPreviousData });

export const useProduct = (slug: string) =>
  useQuery({ queryKey: qk.product(slug), queryFn: () => api.getProductBySlug(slug) });

export const useFeaturedProducts = () =>
  useQuery({ queryKey: qk.featured, queryFn: () => api.listFeaturedProducts() });

export const useSuppliers = () =>
  useQuery({ queryKey: qk.suppliers, queryFn: () => api.listSuppliers() });

export const useSupplier = (slug: string) =>
  useQuery({ queryKey: qk.supplier(slug), queryFn: () => api.getSupplierBySlug(slug) });

export const useWarehouses = () =>
  useQuery({ queryKey: qk.warehouses, queryFn: () => api.listWarehouses() });

export const useVehicles = () =>
  useQuery({ queryKey: qk.vehicles, queryFn: () => api.listVehicles() });

export const useRates = () => useQuery({ queryKey: qk.rates, queryFn: () => api.listRates() });

export const useRoadConditions = () =>
  useQuery({ queryKey: qk.roadConditions, queryFn: () => api.listRoadConditions() });

export const useOrders = () => useQuery({ queryKey: qk.orders, queryFn: () => api.listOrders() });
export const useOrder = (code: string | undefined) =>
  useQuery({ queryKey: qk.order(code ?? ""), queryFn: () => api.getOrder(code!), enabled: !!code });

export const useQuotations = () =>
  useQuery({ queryKey: qk.quotations, queryFn: () => api.listQuotations() });

/** One run per pickup; all go to the same site. */
export const useCalculateDeliveries = () =>
  useMutation({ mutationFn: (reqs: DeliveryRequest[]) => Promise.all(reqs.map((r) => api.calculateDelivery(r))) });

export const useOverview = (role: Role) =>
  useQuery({ queryKey: qk.overview(role), queryFn: () => api.getOverview(role) });

export const useUsers = () => useQuery({ queryKey: qk.users, queryFn: () => api.listUsers() });

/** Every create refreshes its own list plus the dashboards that count it. */
function useCreate<I, O>(fn: (input: I) => Promise<O>, keys: readonly (readonly string[])[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all([...keys, ["overview"]].map((queryKey) => qc.invalidateQueries({ queryKey }))),
  });
}

export const useCreateUser = () => useCreate(api.createUser, [qk.users]);
export const useCreateProduct = () => useCreate(api.createProduct, [["products"], ["product"], qk.categories]);
export const useCreateWarehouse = () => useCreate(api.createWarehouse, [qk.warehouses]);
export const useCreateVehicle = () => useCreate(api.createVehicle, [qk.vehicles]);
export const useCreateRoadReport = () => useCreate(api.createRoadReport, [qk.roadConditions]);
export const useCreateEnquiry = () => useCreate(api.createEnquiry, [qk.orders]);
export const useCreateCategory = () => useCreate(api.createCategory, [qk.categories]);
export const useCreateSupplier = () => useCreate(api.createSupplier, [qk.suppliers]);
export const useCreateRate = () => useCreate(api.createRate, [qk.rates]);
export const useCreateAssignment = () => useCreate(api.createAssignment, [qk.orders, qk.vehicles, qk.drivers]);
export const useDrivers = () => useQuery({ queryKey: qk.drivers, queryFn: () => api.listDrivers() });
export const useCreateDriver = () => useCreate(api.createDriver, [qk.drivers]);
export const useUpdateAvailability = () => useCreate(api.updateAvailability, [qk.vehicles]);
export const useSendQuotation = () => useCreate(api.sendQuotation, [qk.orders, qk.quotations]);
export const useUpdateStock = () => useCreate(api.updateStock, [["products"], ["product"]]);

export const useSettings = () => useQuery({ queryKey: qk.settings, queryFn: () => api.getSettings() });

export const useUpdateSettings = () => useCreate(api.updateSettings, [qk.settings]);

/** Polled until the tracking socket exists; a fix written in another tab lands at once. */
export function useVehiclePositions() {
  const qc = useQueryClient();
  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === POSITIONS_KEY) qc.invalidateQueries({ queryKey: qk.positions });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [qc]);
  return useQuery({ queryKey: qk.positions, queryFn: () => api.listVehiclePositions(), refetchInterval: 15_000 });
}

export const useReportLocation = () => useMutation({ mutationFn: (p: VehiclePosition) => api.reportLocation(p) });
