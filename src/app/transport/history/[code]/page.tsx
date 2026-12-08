import { OrderDetail } from "@/features/orders/order-detail";

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <OrderDetail code={decodeURIComponent(code)} listPath="/transport/history" listLabel="Delivery history" />;
}
