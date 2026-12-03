import { Container } from "@/components/common/container";
import { ProductDetail } from "@/features/products/product-detail";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Container className="py-10">
      <ProductDetail slug={slug} />
    </Container>
  );
}
