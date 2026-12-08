import { ClientReport } from "@/features/clients/client-report";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientReport id={decodeURIComponent(id)} />;
}
