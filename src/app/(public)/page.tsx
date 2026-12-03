import { Hero } from "@/components/home/hero";
import { CategoriesStrip, ProductShowcase } from "@/components/home/dynamic";
import { ClientReviews } from "@/components/home/client-reviews";
import { HowItWorks, LogisticsIntelligence } from "@/components/home/static-sections";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ProductShowcase />
      <CategoriesStrip />
      <LogisticsIntelligence />
      <ClientReviews />
      <HowItWorks />
    </>
  );
}
