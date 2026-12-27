import Link from "next/link";
import { ArrowRight, Frown, Meh, Smile } from "lucide-react";
import { PlatesArt } from "@/components/spice/art";
import { buttonVariants } from "@/components/ui/button";
import { formatDay } from "@/lib/dates";
import type { DishTotal, Review } from "@/lib/insights";
import type { Dict, Lang } from "@/i18n";
import { cn } from "@/lib/utils";

/** Small pieces shared by the owner's pages. */

export const More = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="inline-flex min-h-8 items-center gap-1 rounded-md text-[15px] font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/35">
    {children} <ArrowRight className="size-4" />
  </Link>
);

export function DishPhoto({ src, className }: { src?: string | null; className?: string }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden bg-[#ece5d9]", className)}>
      {src ? (
        <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-[#a99f8c]">
          <PlatesArt className="h-1/2 max-h-14" />
        </span>
      )}
    </span>
  );
}

/** One dish in a "selling fastest" row: place, photo, name, how it compares with the top one. */
export function DishCard({ rank, dish, max, soldLabel }: { rank: number; dish: DishTotal; max: number; soldLabel: string }) {
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white">
      <span className="relative block">
        <DishPhoto src={dish.imageUrl} className="aspect-[4/3] w-full" />
        <span className="num absolute top-2 left-2 inline-flex size-6 items-center justify-center rounded-[7px] bg-navy text-xs font-semibold text-marigold">{rank}</span>
      </span>
      <span className="flex flex-1 flex-col gap-0.5 p-3">
        <span className="line-clamp-2 text-[15px] leading-snug font-semibold text-foreground">{dish.name}</span>
        {dish.category && <span className="truncate text-[13px] text-muted-foreground">{dish.category}</span>}
        <span className="mt-auto flex items-center gap-2 pt-2.5">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ece5d9]">
            <span className="grow-x block h-full rounded-full bg-primary" style={{ width: `${Math.max(4, (dish.qty / Math.max(1, max)) * 100)}%`, "--i": rank } as React.CSSProperties} />
          </span>
          <span className="shrink-0 text-[13px] font-semibold tabular-nums">{soldLabel}</span>
        </span>
      </span>
    </li>
  );
}

export const FACE = {
  3: { Icon: Smile, cls: "bg-success-soft text-[#17663a]" },
  2: { Icon: Meh, cls: "bg-warning-soft text-warning" },
  1: { Icon: Frown, cls: "bg-destructive-soft text-destructive-strong" },
} as const;

/** What one guest said, and which bill and waiter it was about. */
export function ReviewLine({ review: r, t, lang }: { review: Review; t: Dict; lang: Lang }) {
  const { Icon, cls } = FACE[r.rating as 1 | 2 | 3] ?? FACE[2];
  const facts = [t.common.table(r.tableNumber), formatDay(r.createdAt, lang), r.staff].filter(Boolean);
  return (
    <li className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
      <span role="img" aria-label={t.customer.rate[r.rating - 1]} className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-lg", cls)}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className={cn("text-[15px] leading-snug break-words", r.comment ? "text-foreground" : "text-muted-foreground")}>{r.comment || t.customer.rate[r.rating - 1]}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {facts.join(" · ")}
          {r.billNumber !== null && (
            <>
              {" · "}
              <Link href={`/dashboard/bills?bill=${r.billNumber}`} className="rounded-sm font-medium whitespace-nowrap text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/35">
                {t.panel.bill(r.billNumber)}
              </Link>
            </>
          )}
        </p>
      </div>
    </li>
  );
}

/** Parts of a whole on one bar, each named and written out underneath. */
export function SplitBar({ parts }: { parts: { key: string; label: string; value: number; display: string; color: string; note?: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <div className="space-y-4">
      <div className="flex h-3.5 gap-0.5" aria-hidden>
        {total === 0 ? (
          <span className="flex-1 rounded-[5px] bg-[#ece5d9]" />
        ) : (
          parts.filter((p) => p.value > 0).map((p) => <span key={p.key} className="min-w-1 rounded-[5px]" style={{ flexGrow: p.value, flexBasis: 0, background: p.color }} />)
        )}
      </div>
      <dl className="space-y-2.5">
        {parts.map((p) => (
          <div key={p.key} className="flex items-baseline gap-2.5">
            <span aria-hidden className="size-2.5 shrink-0 self-center rounded-[3px]" style={{ background: p.color }} />
            <dt className="min-w-0 flex-1 text-[15px] leading-snug break-words text-foreground">{p.label}</dt>
            <dd className="num shrink-0 text-[17px] font-semibold text-foreground">{p.display}</dd>
            {total > 0 && <dd className="num w-11 shrink-0 text-right text-sm text-muted-foreground">{Math.round((p.value / total) * 100)}%</dd>}
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Newer / older under a long list. */
export function Pager({ page, pages, href, t }: { page: number; pages: number; href: (page: number) => string; t: Dict }) {
  if (pages <= 1) return null;
  const step = (to: number, label: string) =>
    to < 1 || to > pages ? (
      <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-45")}>{label}</span>
    ) : (
      <Link href={href(to)} className={buttonVariants({ variant: "outline", size: "sm" })}>
        {label}
      </Link>
    );
  return (
    <nav aria-label={t.common.page(page, pages)} className="flex items-center justify-between pt-1">
      {step(page - 1, t.common.newer)}
      <span className="num text-sm text-muted-foreground">{t.common.page(page, pages)}</span>
      {step(page + 1, t.common.older)}
    </nav>
  );
}

/** "Label ........ ₹1,200" on a printed slip. */
export function SlipLine({ label, value, sub, strong = false, href }: { label: React.ReactNode; value: React.ReactNode; sub?: React.ReactNode; strong?: boolean; href?: string }) {
  const body = (
    <>
      <dt className={cn("shrink-0 text-[15px]", strong ? "font-semibold text-foreground" : "text-[#55575e]")}>{label}</dt>
      <span aria-hidden className="mb-[5px] min-w-4 flex-1 self-end border-b-2 border-dotted border-[#d5ccbc]" />
      <dd className={cn("num shrink-0 text-right text-foreground", strong ? "text-[17px] font-semibold" : "text-[15px]")}>
        {value}
        {sub && <span className="ml-2 text-sm text-muted-foreground">{sub}</span>}
      </dd>
      {href && <ArrowRight aria-hidden className="size-4 shrink-0 self-center text-primary" />}
    </>
  );
  return href ? (
    <Link href={href} className="-mx-2 flex min-h-9 items-baseline gap-2 rounded-md px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/35">
      {body}
    </Link>
  ) : (
    <div className="flex items-baseline gap-2 py-1.5">{body}</div>
  );
}
