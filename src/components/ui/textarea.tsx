import * as React from "react";
import { cn } from "@/lib/utils";
import { fieldChrome } from "@/lib/field-styles";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldChrome, "min-h-20 px-3 py-2 text-sm", className)}
      {...props}
    />
  );
}

export { Textarea };
