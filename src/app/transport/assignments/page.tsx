import { DispatchBoard } from "@/features/dispatch/dispatch-board";

export default function TransportAssignmentsPage() {
  return <DispatchBoard title="Assignments" description="Your vehicles and drivers out on deliveries now." sections={["moving"]} />;
}
