"use client";
import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/common/container";
import { SectionHeading } from "@/components/common/section-heading";
import { ProductCard } from "@/components/marketplace/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useCategories, useProducts } from "@/lib/api/hooks";

/** Bento placement by position: tall, normal, tall, normal, normal, wide — fills a 3×3 grid. */
const TILE = [
  "lg:row-span-2",
  "",
  "lg:row-span-2",
  "",
  "",
  "lg:col-span-2",
];

export function CategoriesStrip() {
  const { data, isLoading } = useCategories();
  return (
    <section className="section bg-card">
      <Container>
        <SectionHeading
          title="Shop by category"
          body="Everything a site needs, from the first bag of cement to the crane that lifts the last beam."
          href="/marketplace"
          linkLabel="Browse all products"
        />
        <div className="mt-10 grid auto-rows-55 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-flow-dense lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className={cn("rounded-2xl", TILE[i])} />
              ))
            : data?.map((c, i) => (
                <Link
                  key={c.id}
                  href={`/marketplace?category=${c.id}`}
                  className={cn(
                    "group relative isolate flex flex-col justify-end overflow-hidden rounded-2xl bg-graphite p-5 text-white",
                    TILE[i % TILE.length],
                  )}
                >
                  {c.image ? (
                    <Image
                      src={c.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
                      className="-z-10 object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : null}
                  <div className="absolute inset-0 -z-10 bg-linear-to-t from-[rgb(15_20_25/0.85)] via-[rgb(15_20_25/0.25)] to-transparent" />
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-sm text-white/70">
                        {c.kind === "machinery" ? "Machinery for hire or sale" : "Material"}
                      </p>
                      <h3 className="mt-1 font-display text-3xl font-bold leading-none">{c.name}</h3>
                    </div>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm transition-colors group-hover:bg-primary">
                      <ArrowUpRight className="size-5" />
                    </span>
                  </div>
                  <span className="sr-only">
                    {c.productCount} {c.productCount === 1 ? "product" : "products"}
                  </span>
                </Link>
              ))}
        </div>
      </Container>
    </section>
  );
}

export function ProductShowcase() {
  const { data: categories } = useCategories();
  const [categoryId, setCategoryId] = React.useState("");
  const { data, isLoading, isPlaceholderData } = useProducts({ categoryId: categoryId || undefined, perPage: 8 });
  const chips = [{ id: "", name: "All" }, ...(categories ?? [])];

  return (
    <section className="section">
      <Container>
        <SectionHeading
          title="Ready to order"
          body="Prices from verified suppliers. Delivery is worked out for your site before you order."
          href={categoryId ? `/marketplace?category=${categoryId}` : "/marketplace"}
          linkLabel="View all products"
        />
        <div className="-mx-1 mt-7 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
          {chips.map((c) => (
            <button
              key={c.id || "all"}
              type="button"
              aria-pressed={categoryId === c.id}
              onClick={() => setCategoryId(c.id)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-medium ring-1 transition-colors",
                categoryId === c.id
                  ? "bg-graphite text-white ring-graphite"
                  : "bg-card text-muted-foreground ring-border hover:text-foreground hover:ring-graphite/40",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div
          className={cn(
            "mt-6 grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-4",
            isPlaceholderData && "opacity-60",
          )}
        >
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-96 rounded-2xl" />)
            : data?.items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </Container>
    </section>
  );
}
