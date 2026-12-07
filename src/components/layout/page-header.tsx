import * as React from "react";
import { Construction } from "lucide-react";
import { EmptyState } from "@/components/common/misc";

export function PageHeader({
  title,
  description,
  action,
  badge,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="font-display text-xl font-bold sm:text-2xl">{title}</h2>
          {badge}
        </div>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Honest placeholder for a screen that is navigable but not yet built this pass. */
export function ComingNext({ title, note }: { title: string; note?: string }) {
  return (
    <EmptyState
      icon={<Construction />}
      title={title}
      description={note ?? "This screen is part of the next build pass. The navigation and layout are in place."}
    />
  );
}
