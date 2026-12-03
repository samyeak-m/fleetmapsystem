import { PageHeader } from "@/components/layout/page-header";
import { DeliveryPlanner } from "@/features/delivery-estimate/delivery-planner";

export default function DispatcherPlanningPage() {
  return (
    <div>
      <PageHeader
        title="Delivery planning"
        description="Analyse the route, compare vehicle suitability and costs, then assign. Internal operating estimates — confirm the final price before dispatch."
      />
      <DeliveryPlanner />
    </div>
  );
}
