import { Badge } from "@/components/ui/badge";
import type { OrderStatus, Product, SuitabilityVerdict, VehicleAvailability } from "@/types";
import type { QuotationState } from "@/lib/quotations";
import { sentenceFromSnake } from "@/lib/formatting";

type Variant = React.ComponentProps<typeof Badge>["variant"];

/** Pill with a leading dot, so state never relies on the tint alone. */
export function StatusBadge({ variant, children }: { variant: Variant; children: React.ReactNode }) {
  return (
    <Badge variant={variant} className="gap-1.5 rounded-full px-2.5 py-1">
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </Badge>
  );
}

const ORDER_VARIANT: Partial<Record<OrderStatus, Variant>> = {
  delivered: "success",
  in_transit: "info",
  confirmed: "info",
  cancelled: "muted",
  rejected: "destructive",
  failed_delivery: "destructive",
  quotation_received: "warning",
  awaiting_buyer_approval: "warning",
  enquiry_submitted: "secondary",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusBadge variant={ORDER_VARIANT[status] ?? "secondary"}>{sentenceFromSnake(status)}</StatusBadge>;
}

const VERDICT: Record<SuitabilityVerdict, { variant: Variant; label: string }> = {
  feasible: { variant: "success", label: "Feasible" },
  warning: { variant: "warning", label: "Manual review" },
  not_feasible: { variant: "destructive", label: "Not feasible" },
};

export function VerdictBadge({ verdict }: { verdict: SuitabilityVerdict }) {
  const v = VERDICT[verdict];
  return <Badge variant={v.variant}>{v.label}</Badge>;
}

const AVAIL: Record<VehicleAvailability, Variant> = {
  available: "success",
  reserved: "warning",
  assigned: "info",
  on_delivery: "info",
  under_maintenance: "muted",
  inactive: "muted",
};

export function AvailabilityBadge({ status }: { status: VehicleAvailability }) {
  return <StatusBadge variant={AVAIL[status]}>{sentenceFromSnake(status)}</StatusBadge>;
}

const STOCK: Record<Product["availability"], Variant> = {
  in_stock: "success",
  low_stock: "warning",
  made_to_order: "info",
  out_of_stock: "muted",
};

export function StockBadge({ status }: { status: Product["availability"] }) {
  return <StatusBadge variant={STOCK[status]}>{sentenceFromSnake(status)}</StatusBadge>;
}

const QUOTE: Record<QuotationState, Variant> = {
  awaiting_buyer: "warning",
  accepted: "success",
  rejected: "destructive",
  expired: "muted",
};

export function QuotationStateBadge({ state }: { state: QuotationState }) {
  return <StatusBadge variant={QUOTE[state]}>{sentenceFromSnake(state)}</StatusBadge>;
}
