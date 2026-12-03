"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BadgeCheck, Calculator, ChevronRight, FileText, MapPin, MessageSquare, Warehouse } from "lucide-react";
import { useProduct } from "@/lib/api/hooks";
import { ProductThumb } from "@/components/marketplace/product-thumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, Unknown } from "@/components/common/misc";
import { DeliveryPlanner } from "@/features/delivery-estimate/delivery-planner";
import { formatNPR, unitLabel } from "@/lib/formatting";

export function ProductDetail({ slug }: { slug: string }) {
  const { data: product, isLoading } = useProduct(slug);
  const [planning, setPlanning] = React.useState(false);

  if (isLoading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <Skeleton className="aspect-[4/3] rounded-lg" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    );
  }
  if (!product) {
    return <EmptyState icon={<FileText />} title="Product not found" description="This product may have been removed." action={<Button asChild><Link href="/marketplace">Back to marketplace</Link></Button>} />;
  }

  const avail: Record<string, string> = {
    in_stock: "In stock", low_stock: "Low stock", made_to_order: "Made to order", out_of_stock: "Out of stock",
  };

  return (
    <div>
      <nav className="mb-6 flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/marketplace" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="size-3.5" />
        <Link href={`/marketplace?category=${product.categoryId}`} className="hover:text-foreground">{product.categoryName}</Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <ProductThumb product={product} className="aspect-[16/10] rounded-lg" sizes="(min-width: 1024px) 60vw, 100vw" preload />

          {product.description ? (
            <div className="mt-6">
              <h2 className="font-display text-lg font-semibold">Description</h2>
              <p className="mt-2 text-sm text-muted-foreground">{product.description}</p>
            </div>
          ) : null}

          <div className="mt-6">
            <h2 className="font-display text-lg font-semibold">Specifications</h2>
            <dl className="mt-3 divide-y divide-border rounded-lg border border-border">
              {product.specs.map((s) => (
                <div key={s.label} className="grid grid-cols-2 gap-4 px-4 py-2.5 text-sm">
                  <dt className="text-muted-foreground">{s.label}</dt>
                  <dd className="font-medium">{s.value ?? <Unknown />}</dd>
                </div>
              ))}
              {product.kind === "material" && product.unit === "m3" && product.densityKgM3 == null ? (
                <div className="px-4 py-2.5 text-xs text-muted-foreground">
                  Density not recorded — volume is not converted to weight for suitability checks.
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        {/* Purchase panel */}
        <aside>
          <div className="sticky top-20 rounded-lg border border-border bg-card p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">{product.categoryName}</span>
              <Badge variant={product.availability === "in_stock" ? "success" : product.availability === "out_of_stock" ? "muted" : "warning"}>
                {avail[product.availability]}
              </Badge>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold">{product.name}</h1>

            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-bold">
                {product.price == null ? "On request" : formatNPR(product.price)}
              </span>
              {product.price != null ? <span className="text-muted-foreground">/ {unitLabel(product.unit)}</span> : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Minimum order {product.minOrderQty} {unitLabel(product.unit)}</p>

            <div className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm">
              <Link href={`/suppliers`} className="flex items-center gap-2 hover:text-primary">
                {product.supplierName}
                {product.supplierVerified ? <BadgeCheck className="size-4 text-success" /> : null}
              </Link>
              <p className="flex items-center gap-2 text-muted-foreground"><Warehouse className="size-4" />{product.warehouseName}</p>
              <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="size-4" />{product.district}</p>
            </div>

            <div className="mt-5 grid gap-2">
              <Button size="lg" onClick={() => setPlanning((v) => !v)}>
                <Calculator className="size-4" /> {planning ? "Hide delivery calculator" : "Calculate delivery"}
              </Button>
              <Button variant="outline" onClick={() => toast.success("Enquiry sent (demo)", { description: "The supplier will respond with availability." })}>
                <MessageSquare className="size-4" /> Send enquiry
              </Button>
              <Button variant="ghost" onClick={() => toast.success("Quotation requested (demo)")}>
                <FileText className="size-4" /> Request quotation
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {planning ? (
        <div className="mt-10 border-t border-border pt-8">
          <h2 className="mb-5 font-display text-xl font-bold">Delivery for {product.name}</h2>
          <DeliveryPlanner product={product} />
        </div>
      ) : null}
    </div>
  );
}
