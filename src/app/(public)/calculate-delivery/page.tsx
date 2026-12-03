import type { Metadata } from "next";
import { Container } from "@/components/common/container";
import { Eyebrow } from "@/components/common/misc";
import { DeliveryPlanner } from "@/features/delivery-estimate/delivery-planner";

export const metadata: Metadata = {
  title: "Calculate delivery",
  description: "Compare vehicles, routes and transparent delivery costs for construction materials.",
};

export default function CalculateDeliveryPage() {
  return (
    <Container className="py-10">
      <Eyebrow>Logistics intelligence</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-bold">Calculate delivery</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Pick a product, quantity and destination to see road-aware routes, vehicle suitability and a
        transparent delivery cost. Figures are estimates, not confirmed prices.
      </p>
      <div className="mt-8">
        <DeliveryPlanner />
      </div>
    </Container>
  );
}
