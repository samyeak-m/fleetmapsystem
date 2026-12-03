import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Boxes, Container, HardHat, Layers, Package, Truck } from "lucide-react";
import type { Product } from "@/types";

const ICONS = [Boxes, Layers, HardHat, Container, Package, Truck];

function glyphFor(categoryId: string) {
  const n = categoryId.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return ICONS[n % ICONS.length];
}

export function ProductThumb({
  product,
  className,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw",
  preload,
}: {
  product: Pick<Product, "name" | "categoryId" | "kind" | "image">;
  className?: string;
  sizes?: string;
  preload?: boolean;
}) {
  const badge =
    product.kind === "machinery" ? (
      <span className="absolute left-3 top-3 rounded-md bg-graphite/85 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
        Machinery
      </span>
    ) : null;

  if (product.image) {
    return (
      <div className={cn("relative overflow-hidden bg-muted", className)}>
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes={sizes}
          preload={preload}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {badge}
      </div>
    );
  }

  const initials = product.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-graphite text-graphite-foreground",
        className,
      )}
      aria-hidden
    >
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: "repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 14px)" }}
      />
      {React.createElement(glyphFor(product.categoryId), { className: "size-10 text-primary/80", strokeWidth: 1.5 })}
      <span className="absolute bottom-2 right-3 font-mono text-xs tracking-widest text-graphite-foreground/50">
        {initials}
      </span>
      {badge}
    </div>
  );
}
