import { ProductCatalogue } from "@/features/products/product-catalogue";

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ supplier?: string | string[] }> }) {
  const { supplier } = await searchParams;
  return (
    <ProductCatalogue
      description="Every listing across suppliers."
      showSupplier
      supplierId={typeof supplier === "string" && supplier ? supplier : undefined}
    />
  );
}
