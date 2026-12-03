"use client";
import { useQuery, useMutation, keepPreviousData } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { DeliveryRequest, ProductQuery } from "@/lib/api/types";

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

export const useQuotations = () =>
  useQuery({ queryKey: qk.quotations, queryFn: () => api.listQuotations() });

export const useCalculateDelivery = () =>
  useMutation({ mutationFn: (req: DeliveryRequest) => api.calculateDelivery(req) });
