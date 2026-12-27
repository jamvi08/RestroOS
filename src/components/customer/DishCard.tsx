"use client";

import { Flame, Plus } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { Stepper } from "@/components/ui/stepper";
import { VegMark } from "@/components/ui/veg-mark";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { MenuItem } from "./types";

/** ADD, then − 2 + in the same spot. */
function AddControl({ item, quantity, onChange, className }: { item: MenuItem; quantity: number; onChange: (quantity: number) => void; className?: string }) {
  const t = useT();
  return quantity > 0 ? (
    <Stepper value={quantity} onChange={onChange} less={t.customer.oneLess(item.name)} more={t.customer.oneMore(item.name)} className={cn("border-primary bg-primary-soft shadow-sm", className)} />
  ) : (
    <button
      type="button"
      aria-label={`${t.common.add} ${item.name}`}
      onClick={() => onChange(1)}
      className={cn(
        "inline-flex h-[47px] min-w-[111px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-primary/35 bg-white px-4 text-base font-semibold text-primary shadow-sm transition-colors outline-none hover:border-primary hover:bg-primary-soft focus-visible:ring-3 focus-visible:ring-ring/35",
        className
      )}
    >
      {t.common.addBtn} <Plus className="size-[18px]" />
    </button>
  );
}

type Props = {
  item: MenuItem;
  price: string;
  quantity: number;
  canOrder: boolean;
  onChange: (quantity: number) => void;
};

/** One dish in the menu list. */
export function DishCard({ item, price, quantity, canOrder, onChange }: Props) {
  const t = useT();
  const control = canOrder && item.isAvailable ? <AddControl item={item} quantity={quantity} onChange={onChange} /> : null;

  return (
    <article className={cn("flex h-full gap-4 rounded-[22px] border bg-card p-4 shadow-panel transition-colors", quantity > 0 ? "border-primary" : "border-white/70")}>
      <div className={cn("flex min-w-0 flex-1 flex-col", !item.isAvailable && "opacity-60")}>
        {(item.isBestseller || item.isSpicy) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {item.isBestseller && <Chip tone="marigold">{t.customer.bestseller}</Chip>}
            {item.isSpicy && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-destructive-strong">
                <Flame aria-hidden className="size-4" /> {t.common.spicy}
              </span>
            )}
          </div>
        )}
        <h3 className="flex items-start gap-2 text-[17px] leading-snug font-semibold tracking-[-0.01em] text-foreground">
          <VegMark isVeg={item.isVeg} className="mt-1" />
          <span className="min-w-0 break-words">{item.name}</span>
        </h3>
        <p className="num mt-1 text-[17px] font-semibold text-foreground">{price}</p>
        {item.description && <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug text-[#55575e]">{item.description}</p>}
      </div>

      <div className={cn("relative flex w-[116px] shrink-0 flex-col items-center", item.imageUrl ? "self-start" : "justify-center")}>
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn("size-[116px] rounded-xl bg-muted object-cover", control && "mb-[26px]", !item.isAvailable && "opacity-60 grayscale")}
          />
        )}
        {!item.isAvailable ? (
          <span className={cn("rounded-full bg-navy px-3 py-1 text-sm font-medium whitespace-nowrap text-white", item.imageUrl && "absolute bottom-2")}>{t.common.soldOut}</span>
        ) : (
          control && <span className={cn(item.imageUrl && "absolute bottom-0")}>{control}</span>
        )}
      </div>
    </article>
  );
}

/** Smaller card for the sideways "Popular here" row. */
export function PopularCard({ item, price, quantity, canOrder, onChange }: Props) {
  return (
    <article className={cn("flex w-[159px] shrink-0 snap-start flex-col rounded-[22px] border bg-card p-3 shadow-panel", quantity > 0 ? "border-primary" : "border-white/70")}>
      {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" decoding="async" className="h-[104px] w-full rounded-xl bg-muted object-cover" />}
      <h3 className={cn("flex items-start gap-2 text-base leading-snug font-semibold text-foreground", item.imageUrl && "mt-2.5")}>
        <VegMark isVeg={item.isVeg} className="mt-[3px]" />
        <span className="line-clamp-2 min-w-0 break-words">{item.name}</span>
      </h3>
      <p className="num mt-1 text-base font-semibold text-foreground">{price}</p>
      {canOrder && (
        <div className="mt-auto pt-2.5">
          <AddControl item={item} quantity={quantity} onChange={onChange} className={quantity > 0 ? "w-full justify-between" : "w-full"} />
        </div>
      )}
    </article>
  );
}
