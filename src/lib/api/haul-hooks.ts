"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { haul } from "@/lib/api/client";
import type { PlanInput } from "@/lib/api/haul-types";

export const hk = {
  network: ["haul", "network"] as const,
  pricing: ["haul", "pricing"] as const,
  inquiries: ["haul", "inquiries"] as const,
  orders: ["haul", "orders"] as const,
  clients: ["haul", "clients"] as const,
  deliveries: ["haul", "deliveries"] as const,
  delivery: (id: string) => ["haul", "delivery", id] as const,
};

export const useNetwork = () => useQuery({ queryKey: hk.network, queryFn: haul.getNetwork, staleTime: 60_000 });
export const useHaulPricing = () => useQuery({ queryKey: hk.pricing, queryFn: haul.getPricing });
export const useInquiries = () => useQuery({ queryKey: hk.inquiries, queryFn: haul.listInquiries });
export const useHaulOrders = () => useQuery({ queryKey: hk.orders, queryFn: haul.listOrders });
export const useClientBook = () => useQuery({ queryKey: hk.clients, queryFn: haul.listClients });
export const useHaulDeliveries = () => useQuery({ queryKey: hk.deliveries, queryFn: haul.listDeliveries });
export const useHaulDelivery = (id: string | null) =>
  useQuery({ queryKey: hk.delivery(id ?? ""), queryFn: () => haul.getDelivery(id!), enabled: !!id });

export const usePlanRoute = () => useMutation({ mutationFn: (input: PlanInput) => haul.planRoute(input) });
export const useSharedLoad = () => useMutation({ mutationFn: haul.sharedLoad });

/** Every haulage write can move orders, deliveries, the fleet and the client book, so refresh them all. */
function useWrite<I, O>(fn: (input: I) => Promise<O>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["haul"] }) });
}

export const useCreateSegment = () => useWrite(haul.createSegment);
export const useUpdateSegment = () => useWrite(haul.updateSegment);
export const useUpdateHaulPricing = () => useWrite(haul.updatePricing);
export const useUpdateCategory = () => useWrite(haul.updateCategory);
export const useCreateInquiry = () => useWrite(haul.createInquiry);
export const useReplyInquiry = () => useWrite(haul.replyInquiry);
export const useConvertInquiry = () => useWrite(haul.convertInquiry);
export const useCreateHaulOrder = () => useWrite(haul.createOrder);
export const useDeleteHaulOrder = () => useWrite(haul.deleteOrder);
export const useCreateHaulDelivery = () => useWrite(haul.createDelivery);
export const useAdvanceLeg = () => useWrite(haul.advanceLeg);
export const useReportDelay = () => useWrite(haul.reportDelay);
export const useReplan = () => useWrite(haul.replan);
