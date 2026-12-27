"use client"

import * as React from "react"
import { cn } from "cn"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useT } from "@/i18n/client"

/** Password field with an eye to see what was typed. */
function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const t = useT()
  const [shown, setShown] = React.useState(false)
  const Icon = shown ? EyeOff : Eye
  return (
    <div className="relative">
      <Input type={shown ? "text" : "password"} className={cn("pr-13", className)} {...props} />
      <button
        type="button"
        aria-label={shown ? t.auth.hidePassword : t.auth.showPassword}
        onClick={() => setShown((s) => !s)}
        className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center rounded-r-lg text-[#55575e] outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/35"
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  )
}

export { PasswordInput }
