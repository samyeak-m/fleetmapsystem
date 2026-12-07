import { PageHeader } from "@/components/layout/page-header";
import { DeliveryPlanner } from "@/features/delivery-estimate/delivery-planner";

const ORDER_CODE = /^[A-Za-z0-9-]{1,24}$/;

export default async function DispatcherPlanningPage({ searchParams }: { searchParams: Promise<{ order?: string | string[] }> }) {
  const { order } = await searchParams;
  const code = typeof order === "string" && ORDER_CODE.test(order) ? order : undefined;
  return (
    <div>
      <PageHeader
        title="Delivery planning"
        description="Analyse the route, compare vehicle suitability and costs, then assign. Internal operating estimates — confirm the final price before dispatch."
      />
      <DeliveryPlanner key={code ?? "new"} orderCode={code} editableRoute />
    </div>
  );
}
