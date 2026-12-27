import * as React from "react"
import { AlertCircle, CheckCircle2, Info } from "lucide-react"
import { cn } from "cn"

const styles = {
  error: { box: "bg-destructive-soft text-destructive-strong", Icon: AlertCircle },
  success: { box: "bg-success-soft text-[#17663a]", Icon: CheckCircle2 },
  info: { box: "bg-warning-soft text-warning", Icon: Info },
}

/** Inline message for form errors and confirmations. */
function Notice({
  tone = "error",
  className,
  children,
}: {
  tone?: keyof typeof styles
  className?: string
  children: React.ReactNode
}) {
  const { box, Icon } = styles[tone]
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-lg p-3.5 text-[15px] leading-snug font-medium", box, className)}
    >
      <Icon className="mt-px size-[18px] shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export { Notice }
