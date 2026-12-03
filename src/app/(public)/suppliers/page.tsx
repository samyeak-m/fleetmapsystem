"use client";
import { Container } from "@/components/common/container";
import { Eyebrow } from "@/components/common/misc";
import { SupplierCard } from "@/components/marketplace/supplier-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSuppliers } from "@/lib/api/hooks";

export default function SuppliersPage() {
  const { data, isLoading } = useSuppliers();
  return (
    <Container className="py-10">
      <Eyebrow>Verified partners</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-bold">Suppliers & dealers</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Construction material suppliers and machinery dealers across the Kathmandu valley.
      </p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-80 rounded-2xl" />)
          : data?.map((s, i) => <SupplierCard key={s.id} supplier={s} preload={i < 3} />)}
      </div>
    </Container>
  );
}
