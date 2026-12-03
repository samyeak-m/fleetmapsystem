"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/common/container";
import { Reveal } from "@/components/common/reveal";
import { Eyebrow } from "@/components/common/misc";
import { ProductCard } from "@/components/marketplace/product-card";
import { SupplierCard } from "@/components/marketplace/supplier-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useCategories, useFeaturedProducts, useSuppliers } from "@/lib/api/hooks";

export function CategoriesStrip() {
  const { data, isLoading } = useCategories();
  return (
    <section className="section">
      <Container>
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Browse by category</Eyebrow>
            <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
              Materials & machinery
            </h2>
          </div>
          <Button variant="ghost" size="sm" asChild className="shrink-0">
            <Link href="/marketplace">All categories <ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        <Reveal group className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)
            : data?.map((c) => (
                <Link
                  key={c.id}
                  href={`/marketplace?category=${c.id}`}
                  className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/40 hover-lift"
                >
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    {c.kind === "machinery" ? "Machinery" : "Material"}
                  </span>
                  <span className="mt-6 font-display text-sm font-semibold leading-snug">{c.name}</span>
                  <span className="mt-1 text-xs text-muted-foreground">{c.productCount} products</span>
                </Link>
              ))}
        </Reveal>
      </Container>
    </section>
  );
}

export function FeaturedProducts() {
  const { data, isLoading } = useFeaturedProducts();
  return (
    <section className="section bg-muted/40">
      <Container>
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Featured supply</Eyebrow>
            <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">Popular right now</h2>
          </div>
          <Button variant="ghost" size="sm" asChild className="shrink-0">
            <Link href="/marketplace">View marketplace <ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        <Reveal group className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-lg" />)
            : data?.map((p) => <ProductCard key={p.id} product={p} />)}
        </Reveal>
      </Container>
    </section>
  );
}

export function FeaturedSuppliers() {
  const { data, isLoading } = useSuppliers();
  return (
    <section className="section">
      <Container>
        <div className="flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Verified partners</Eyebrow>
            <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">Featured suppliers</h2>
          </div>
          <Button variant="ghost" size="sm" asChild className="shrink-0">
            <Link href="/suppliers">All suppliers <ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        <Reveal group className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)
            : data?.slice(0, 4).map((s) => <SupplierCard key={s.id} supplier={s} />)}
        </Reveal>
      </Container>
    </section>
  );
}
