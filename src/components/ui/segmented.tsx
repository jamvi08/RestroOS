"use client"

import { useEffect, useRef } from "react"
import Link, { useLinkStatus } from "next/link"
import { cn } from "cn"
import { centerInRow } from "@/lib/scroll"

const box = "hide-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1.5"
const item = (active: boolean) =>
  cn(
    "relative inline-flex h-10 shrink-0 items-center justify-center rounded-[11px] px-4 text-[15px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
    active ? "bg-primary-soft font-semibold text-primary" : "text-muted-foreground hover:text-foreground"
  )

/** The chosen tab stays in view when the row is wider than the phone. */
function useChosenInView(current: string) {
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    centerInRow(row.current, row.current?.querySelector<HTMLElement>("[aria-current], [aria-pressed=true]"))
  }, [current])
  return row
}

/** A thin bar under the tapped tab while the numbers load. */
function Loading() {
  const { pending } = useLinkStatus()
  return (
    <span
      aria-hidden
      className={cn("absolute inset-x-4 bottom-1 h-0.5 rounded-full bg-primary opacity-0 transition-opacity delay-100", pending && "animate-pulse opacity-100")}
    />
  )
}

/** Tabs that are links, so a view can be shared and the back button works. */
export function SegmentedLinks({
  options,
  current,
  label,
  className,
}: {
  options: { value: string; label: string; href: string }[]
  current: string
  label: string
  className?: string
}) {
  const row = useChosenInView(current)
  return (
    <nav ref={row} aria-label={label} className={cn(box, className)}>
      {options.map((o) => (
        <Link key={o.value} href={o.href} scroll={false} aria-current={o.value === current ? "page" : undefined} className={item(o.value === current)}>
          {o.label}
          <Loading />
        </Link>
      ))}
    </nav>
  )
}

/** Tabs that switch something on this screen. */
export function SegmentedButtons<T extends string>({
  options,
  current,
  onChange,
  label,
  className,
  itemClassName,
}: {
  options: { value: T; label: React.ReactNode }[]
  current: T
  onChange: (value: T) => void
  label: string
  className?: string
  itemClassName?: (active: boolean) => string
}) {
  const row = useChosenInView(current)
  return (
    <div ref={row} role="group" aria-label={label} className={cn(box, className)}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === current} onClick={() => onChange(o.value)} className={cn(item(o.value === current), itemClassName?.(o.value === current))}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
