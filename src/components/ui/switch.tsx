import { cn } from "cn"

/** On/off control with its state written beside it. */
function Switch({
  checked,
  onChange,
  label,
  onText,
  offText,
  side = "left",
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  /** What is being switched, for screen readers: "Dal Makhani" */
  label: string
  onText?: string
  offText?: string
  side?: "left" | "right"
  disabled?: boolean
}) {
  const text = checked ? onText : offText
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={text ? `${label}: ${text}` : label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "group/switch inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold outline-none disabled:opacity-60",
        side === "right" && "flex-row-reverse"
      )}
    >
      <span
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors group-focus-visible/switch:ring-3 group-focus-visible/switch:ring-ring/35",
          checked ? "bg-success" : "bg-[#b3aa99]"
        )}
      >
        <span className={cn("absolute left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform", checked && "translate-x-5")} />
      </span>
      {text && <span className={checked ? "text-success" : "text-muted-foreground"}>{text}</span>}
    </button>
  )
}

export { Switch }
