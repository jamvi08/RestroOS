import * as React from "react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"

/** The 6-digit WhatsApp code. One field, so the phone can fill it in by itself. */
function OtpInput({ className, onDigits, ...props }: Omit<React.ComponentProps<"input">, "type" | "onChange"> & { onDigits: (digits: string) => void }) {
  return (
    <Input
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="••••••"
      onChange={(e) => onDigits(e.target.value.replace(/\D/g, "").slice(0, 6))}
      className={cn("h-16 rounded-xl px-0 pl-[0.45em] text-center font-mono text-[28px] font-semibold tracking-[0.45em] placeholder:font-normal placeholder:text-[#b9ae9a]", className)}
      {...props}
    />
  )
}

export { OtpInput }
