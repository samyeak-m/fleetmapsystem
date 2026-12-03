import { DispatchBoard } from "@/features/dispatch/dispatch-board";

export default function TransportHistoryPage() {
  return <DispatchBoard title="Delivery history" description="Delivered and failed deliveries, newest first." sections={["done"]} />;
}
