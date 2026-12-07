import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

const CAUSES = "road conditions on the day (landslides, closures, roadworks), fuel price, waiting or loading time at your site, and which trucks are free";

/** Shown wherever a price is quoted before dispatch. A buyer who has ordered before gets the shorter, repeat-order wording. */
export function PriceNotice({ repeat = false, className }: { repeat?: boolean; className?: string }) {
  return (
    <div role="note" className={cn("flex gap-2.5 rounded-md border border-border bg-muted/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground", className)}>
      <Info className="mt-0.5 size-3.5 shrink-0 text-foreground" />
      <p>
        {repeat ? (
          <>
            <span className="font-medium text-foreground">Most of the price should match your earlier orders.</span> Some things are still uncertain and can
            change it: {CAUSES}. We confirm the final price before dispatch.
          </>
        ) : (
          <>
            <span className="font-medium text-foreground">This is an estimate, not the final price.</span> It can change with {CAUSES}. We confirm the final
            price before dispatch.
          </>
        )}
      </p>
    </div>
  );
}
