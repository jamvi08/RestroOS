import * as React from "react"
import { cn } from "cn"

/** 10-digit Indian mobile number field with a fixed +91 prefix. */
function PhoneInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <div
      className={cn(
        "flex h-12 w-full overflow-hidden rounded-lg border-[1.5px] border-input bg-white transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/12 hover:border-[#b9ae9a] focus-within:hover:border-primary",
        className
      )}
    >
      <span className="num flex items-center border-r-[1.5px] border-border bg-muted px-4 text-[15px] font-medium text-foreground">+91</span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={10}
        className="num min-w-0 flex-1 bg-transparent px-4 text-lg font-medium text-foreground outline-none placeholder:font-normal placeholder:text-[#76787f]"
        {...props}
      />
    </div>
  )
}

export { PhoneInput }
