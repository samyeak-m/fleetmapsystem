import { BuyerReportView } from "@/features/buyers/buyer-report";

export default async function AdminBuyerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BuyerReportView id={id} />;
}
