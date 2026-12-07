import type { DeliveryLeg, DeliveryLegStatus } from "./types";

/** The one legal next step for a leg: a leg ending at a yard is transferred, the last one completed. */
export const nextLegStatus = (leg: Pick<DeliveryLeg, "status" | "is_transfer_end">): DeliveryLegStatus | null =>
  ({
    pending: "loading" as const,
    loading: "in_transit" as const,
    in_transit: "arrived" as const,
    arrived: leg.is_transfer_end ? ("transferred" as const) : ("completed" as const),
    transferred: null,
    completed: null,
  })[leg.status];

export const isLegDone = (l: Pick<DeliveryLeg, "status">) => l.status === "completed" || l.status === "transferred";

export const LEG_STATUS_LABEL: Record<DeliveryLegStatus, string> = {
  pending: "Waiting",
  loading: "Loading",
  in_transit: "In transit",
  arrived: "Arrived",
  transferred: "Handed over",
  completed: "Delivered",
};

export const LEG_ACTION: Record<DeliveryLegStatus, string> = {
  pending: "",
  loading: "Start loading",
  in_transit: "Dispatch",
  arrived: "Mark arrived",
  transferred: "Mark handed over",
  completed: "Mark delivered",
};
