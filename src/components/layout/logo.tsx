import Link from "next/link";
import { cn } from "@/lib/utils";

/** Stencil "B": a stem and two stacked loads, the way crates and cargo get marked. Same mark as app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-9 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <rect x="8" y="7" width="4" height="18" rx="1" fill="#fff" />
      <path d="M14 7h5a4 4 0 0 1 0 8h-5z" fill="#fff" />
      <path d="M14 17h6a4 4 0 0 1 0 8h-6z" fill="#fff" />
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
  tone = "default",
}: {
  className?: string;
  href?: string;
  tone?: "default" | "light";
}) {
  return (
    <Link href={href} aria-label="BuildHaul home" className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-[1.6rem] font-bold leading-none tracking-[-0.01em]",
          tone === "light" ? "text-white" : "text-foreground",
        )}
      >
        BuildHaul
      </span>
    </Link>
  );
}
