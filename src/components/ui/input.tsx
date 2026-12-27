import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

/** Shared look for text fields, selects and textareas. */
const fieldStyles =
  "w-full min-w-0 rounded-lg border-[1.5px] border-input bg-white text-base text-foreground transition-[border-color,box-shadow] outline-none placeholder:text-[#76787f] hover:border-[#b9ae9a] focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/12 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 aria-invalid:border-destructive"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(fieldStyles, "h-12 px-4 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium", className)}
      {...props}
    />
  )
}

export { Input, fieldStyles }
