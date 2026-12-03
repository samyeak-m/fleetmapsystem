import * as React from "react";
import { cn } from "@/lib/utils";

export function Container({
  className,
  as: Tag = "div",
  ...props
}: React.ComponentProps<"div"> & { as?: React.ElementType }) {
  return <Tag className={cn("container-x", className)} {...props} />;
}
