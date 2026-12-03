import { Hero } from "@/components/home/hero";
import { CategoriesStrip, FeaturedProducts, FeaturedSuppliers } from "@/components/home/dynamic";
import {
  HowItWorks,
  LogisticsIntelligence,
  RegistrationCtas,
} from "@/components/home/static-sections";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoriesStrip />
      <LogisticsIntelligence />
      <FeaturedProducts />
      <FeaturedSuppliers />
      <HowItWorks />
      <RegistrationCtas />
    </>
  );
}
