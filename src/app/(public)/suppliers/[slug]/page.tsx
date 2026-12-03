import { Container } from "@/components/common/container";
import { SupplierProfile } from "@/features/suppliers/supplier-profile";

export default async function SupplierPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Container className="py-10">
      <SupplierProfile slug={slug} />
    </Container>
  );
}
