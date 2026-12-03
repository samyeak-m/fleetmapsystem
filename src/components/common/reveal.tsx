"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Scroll-reveal wrapper. Adds `.in` when scrolled into view; CSS does the (reduced-motion-gated)
 *  animation. Use `group` for staggered children. */
export function Reveal({
  children,
  className,
  group = false,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  group?: boolean;
  as?: React.ElementType;
}) {
  const ref = React.useRef<HTMLElement>(null);
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={cn(group ? "reveal-group" : "reveal", shown && "in", className)}>
      {children}
    </Tag>
  );
}
