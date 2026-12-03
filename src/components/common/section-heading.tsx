import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  title,
  body,
  href,
  linkLabel,
  className,
}: {
  title: string;
  body?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("border-b border-border pb-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 className="font-display text-[clamp(2.25rem,4vw,3.25rem)] font-bold leading-[0.95] tracking-[-0.01em]">
          {title}
        </h2>
        {href ? (
          <Link
            href={href}
            className="group/cta relative isolate inline-flex h-12 shrink-0 items-center gap-3 overflow-hidden rounded-full bg-graphite pl-6 pr-1.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(32_42_50/0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span
              aria-hidden
              className="absolute right-1.5 top-1/2 -z-10 size-9 -translate-y-1/2 rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:scale-[12] group-focus-visible/cta:scale-[12] motion-reduce:transition-none"
            />
            {linkLabel}
            <span className="flex size-9 items-center justify-center">
              <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-0.5" />
            </span>
          </Link>
        ) : null}
      </div>
      {body ? <p className="mt-2 max-w-[70ch] text-base text-muted-foreground sm:text-lg">{body}</p> : null}
    </div>
  );
}
