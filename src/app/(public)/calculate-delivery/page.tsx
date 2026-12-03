import type { Metadata } from "next";
import { Container } from "@/components/common/container";
import { DeliveryPlanner } from "@/features/delivery-estimate/delivery-planner";

export const metadata: Metadata = {
  title: "Calculate delivery",
  description: "Compare vehicles, routes and transparent delivery costs for construction materials.",
};

export default function CalculateDeliveryPage() {
  return (
    <Container className="py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border pb-4">
        <h1 className="font-display text-3xl font-bold">Calculate delivery</h1>
        <p className="text-sm text-muted-foreground">
          Road-aware routes, vehicle checks and an itemised cost. Estimates, not confirmed prices.
        </p>
      </div>
      <div className="mt-5">
        <DeliveryPlanner />
      </div>
    </Container>
  );
}
