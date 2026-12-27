import { Minus, Plus, Trash2 } from "lucide-react"
import { cn } from "cn"

/** − 2 + for a number of dishes. At 1 the minus becomes a bin, so it's clear the dish goes away. */
function Stepper({
  value,
  onChange,
  less,
  more,
  bin = false,
  max = 50,
  disabled,
  className,
}: {
  value: number
  onChange: (next: number) => void
  /** Screen-reader words: "One less Dal Makhani" */
  less: string
  more: string
  bin?: boolean
  max?: number
  disabled?: boolean
  className?: string
}) {
  const btn =
    "inline-flex size-11 items-center justify-center rounded-md outline-none transition-colors hover:bg-primary-soft focus-visible:ring-3 focus-visible:ring-ring/35 disabled:opacity-40"
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-lg border-[1.5px] border-primary/35 bg-white text-primary", className)}>
      <button type="button" aria-label={less} disabled={disabled} onClick={() => onChange(value - 1)} className={btn}>
        {bin && value === 1 ? <Trash2 className="size-[18px] text-destructive" /> : <Minus className="size-[18px]" />}
      </button>
      <span aria-live="polite" className="num min-w-5 text-center text-[17px] font-semibold text-foreground">
        {value}
      </span>
      <button type="button" aria-label={more} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className={btn}>
        <Plus className="size-[18px]" />
      </button>
    </span>
  )
}

export { Stepper }
