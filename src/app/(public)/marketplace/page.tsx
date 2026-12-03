import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/common/container";
import { Eyebrow } from "@/components/common/misc";
import { MarketplaceBrowser } from "@/features/products/marketplace-browser";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Marketplace",
  description: "Browse construction materials and machinery from verified suppliers across Nepal.",
};

export default function MarketplacePage() {
  return (
    <Container className="py-10">
      <Eyebrow>B2B catalogue</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-bold">Marketplace</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Materials and machinery from verified suppliers, with transparent pricing and measurable
        delivery.
      </p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-[60vh] rounded-lg" />}>
          <MarketplaceBrowser />
        </Suspense>
      </div>
    </Container>
  );
}
