/** Single source for form-control chrome so every input/select/textarea matches. */
export const fieldChrome =
  "flex w-full rounded-md border border-input bg-card text-foreground shadow-xs transition-[color,box-shadow] outline-none " +
  "placeholder:text-field-placeholder " +
  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 " +
  "disabled:cursor-not-allowed disabled:opacity-60 " +
  "aria-invalid:border-destructive aria-invalid:ring-destructive/25";

export const fieldSizeDefault = "h-10 px-3 py-2 text-sm";
export const fieldSizeSm = "h-9 px-3 text-sm";
