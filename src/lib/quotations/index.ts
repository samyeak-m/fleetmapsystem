import type { Quotation } from "@/types";

export type QuotationState = "awaiting_buyer" | "accepted" | "rejected" | "expired";

export const currentVersion = (q: Quotation) => q.versions.find((v) => v.version === q.currentVersion) ?? q.versions.at(-1)!;

/** One place decides what a quotation's state is, so buyer, supplier and dashboards agree. */
export function quotationState(q: Quotation, now = Date.now()): QuotationState {
  const v = currentVersion(q);
  if (v.status === "accepted") return "accepted";
  if (v.status === "rejected") return "rejected";
  return new Date(v.validUntil).getTime() < now ? "expired" : "awaiting_buyer";
}
