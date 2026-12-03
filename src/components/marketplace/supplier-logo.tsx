import Image from "next/image";
import type { Supplier } from "@/types";
import { cn } from "@/lib/utils";

/** Supplier's uploaded logo; initials on a graphite tile when there isn't one. */
export function SupplierLogo({
  supplier,
  className,
}: {
  supplier: Pick<Supplier, "name" | "logo">;
  className?: string;
}) {
  if (supplier.logo) {
    return (
      <span className={cn("relative block shrink-0 overflow-hidden rounded-xl bg-card", className)}>
        <Image src={supplier.logo} alt={`${supplier.name} logo`} fill sizes="64px" unoptimized className="object-cover" />
      </span>
    );
  }
  const initials = supplier.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl bg-graphite font-display text-xl font-bold text-primary",
        className,
      )}
      aria-hidden
    >
      {initials}
    </span>
  );
}
