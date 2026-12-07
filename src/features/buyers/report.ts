import type { Order, OrderStatus, PlatformUser, Quotation } from "@/types";
import { quotationState } from "@/lib/quotations";

const COMMITTED: OrderStatus[] = ["confirmed", "awaiting_dispatch", "assigned", "ready_for_pickup", "picked_up", "in_transit", "delivered"];
const AWAITING_BUYER: OrderStatus[] = ["quotation_received", "awaiting_buyer_approval"];
const CLOSED: OrderStatus[] = ["delivered", "cancelled", "rejected", "failed_delivery"];

export interface BuyerReport {
  buyer: PlatformUser;
  orders: Order[];
  quotations: Quotation[];
  /** Value of confirmed and delivered orders. */
  committedNpr: number;
  /** Quoted value still waiting on the buyer's decision. */
  awaitingNpr: number;
  open: number;
  delivered: number;
  failed: number;
  quotesAccepted: number;
  lastOrderAt: string | null;
}

export function orderStage(status: OrderStatus): string {
  if (status === "delivered") return "Delivered";
  if (CLOSED.includes(status)) return "Closed without delivery";
  if (COMMITTED.includes(status)) return "In progress";
  if (AWAITING_BUYER.includes(status)) return "Awaiting decision";
  return "Enquiry";
}

const total = (orders: Order[]) => orders.reduce((a, o) => a + (o.total ?? 0), 0);

// ponytail: aggregated in the browser from full order lists; move to a server report endpoint once order counts grow.
export function buyerReports(users: PlatformUser[], orders: Order[], quotations: Quotation[], now = Date.now()): BuyerReport[] {
  return users
    .filter((u) => u.role === "buyer")
    .map((buyer) => {
      const own = orders.filter((o) => o.buyerId === buyer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const quotes = quotations.filter((q) => q.buyerId === buyer.id);
      return {
        buyer,
        orders: own,
        quotations: quotes,
        committedNpr: total(own.filter((o) => COMMITTED.includes(o.status))),
        awaitingNpr: total(own.filter((o) => AWAITING_BUYER.includes(o.status))),
        open: own.filter((o) => !CLOSED.includes(o.status)).length,
        delivered: own.filter((o) => o.status === "delivered").length,
        failed: own.filter((o) => o.status === "failed_delivery").length,
        quotesAccepted: quotes.filter((q) => quotationState(q, now) === "accepted").length,
        lastOrderAt: own[0]?.createdAt ?? null,
      };
    })
    .sort((a, b) => b.committedNpr - a.committedNpr || a.buyer.name.localeCompare(b.buyer.name));
}
