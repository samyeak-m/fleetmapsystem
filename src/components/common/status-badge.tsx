import { Badge } from "@/components/ui/badge";
import type { OrderStatus, SuitabilityVerdict, VehicleAvailability } from "@/types";
import { titleCaseFromSnake } from "@/lib/formatting";

type Variant = React.ComponentProps<typeof Badge>["variant"];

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
  return <Badge variant={ORDER_VARIANT[status] ?? "secondary"}>{titleCaseFromSnake(status)}</Badge>;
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
  return <Badge variant={AVAIL[status]}>{titleCaseFromSnake(status)}</Badge>;
}
