import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, MapPin, Star } from "lucide-react";
import type { Supplier } from "@/types";
import { SupplierLogo } from "./supplier-logo";

export function SupplierCard({ supplier, preload }: { supplier: Supplier; preload?: boolean }) {
  return (
    <Link
      href={`/suppliers/${supplier.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-border transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative h-36 overflow-hidden bg-graphite">
        {supplier.image ? (
          <Image
            src={supplier.image}
            alt=""
            fill
            preload={preload}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : null}
        <div className="absolute inset-0 bg-linear-to-t from-[rgb(15_20_25/0.55)] to-transparent" />
        {supplier.verified ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-success shadow-sm">
            <BadgeCheck className="size-3.5" /> Verified
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5">
        <SupplierLogo supplier={supplier} className="relative -mt-7 size-14 shadow-md ring-4 ring-card" />
        <h3 className="mt-3 text-lg font-semibold leading-snug transition-colors group-hover:text-primary">
          {supplier.name}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" /> {supplier.district}
        </p>
        {supplier.about ? (
          <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{supplier.about}</p>
        ) : null}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4 text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium">
              {supplier.rating != null ? (
                <>
                  <Star className="size-4 fill-warning text-warning" /> {supplier.rating.toFixed(1)}
                </>
              ) : (
                <span className="text-muted-foreground">No rating yet</span>
              )}
            </span>
            <span className="text-muted-foreground">
              {supplier.productCount} {supplier.productCount === 1 ? "product" : "products"}
            </span>
            <span className="flex size-8 items-center justify-center rounded-full bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <ArrowRight className="size-4" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
