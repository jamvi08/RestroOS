import * as React from "react"
import { cn } from "cn"

const tones = {
  red: "bg-destructive-soft text-destructive-strong",
  coral: "bg-destructive text-white",
  amber: "bg-warning-soft text-warning",
  green: "bg-success-soft text-[#17663a]",
  indigo: "bg-primary-soft text-primary-strong",
  navy: "bg-navy text-marigold",
  marigold: "bg-marigold text-navy",
  plain: "bg-[#ece5d9] text-[#55575e]",
}

/** Small status word. Never colour alone: it always carries text. */
function Chip({ tone = "plain", className, ...props }: React.ComponentProps<"span"> & { tone?: keyof typeof tones }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] leading-5 font-semibold whitespace-nowrap", tones[tone], className)}
      {...props}
    />
  )
}

export { Chip }
export type ChipTone = keyof typeof tones
