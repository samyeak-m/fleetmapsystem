import { DispatchBoard } from "@/features/dispatch/dispatch-board";

export default function TransportRequestsPage() {
  return <DispatchBoard title="Delivery requests" description="Confirmed orders waiting for one of your vehicles." sections={["waiting"]} />;
}
