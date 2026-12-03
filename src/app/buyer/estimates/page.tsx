import { PageHeader } from "@/components/layout/page-header";
import { DeliveryPlanner } from "@/features/delivery-estimate/delivery-planner";

export default function BuyerEstimatesPage() {
  return (
    <div>
      <PageHeader
        title="Delivery estimates"
        description="Compare vehicles, routes and transparent costs before you order. Estimates are not confirmed prices."
      />
      <DeliveryPlanner />
    </div>
  );
}
