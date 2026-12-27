"use client";

import { useState } from "react";
import { ArrowRight, PencilLine, ReceiptIndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Stepper } from "@/components/ui/stepper";
import { VegMark } from "@/components/ui/veg-mark";
import { useT } from "@/i18n/client";
import { totalsFor } from "@/lib/bill-math";
import type { CartItem, MenuItem } from "./types";

/** Label and amount on one line of a bill. */
export function BillLine({ label, amount, strong = false }: { label: string; amount: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between gap-3 text-xl font-semibold text-foreground" : "flex justify-between gap-3 text-base text-[#55575e]"}>
      <dt>{label}</dt>
      <dd className="num">{amount}</dd>
    </div>
  );
}

/** Check the dishes, leave a note for the kitchen, send the order. */
export function CartSheet({
  open,
  onOpenChange,
  items,
  taxRate,
  price,
  onQuantity,
  onNote,
  onPlace,
  placing,
  error,
  ordered,
  onSeeOrders,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  taxRate: number;
  price: (n: number) => string;
  onQuantity: (item: MenuItem, quantity: number) => void;
  onNote: (id: string, note: string) => void;
  onPlace: () => void;
  placing: boolean;
  error: string | null;
  /** Dishes sent earlier, still on this table's bill */
  ordered: { count: number; total: number } | null;
  onSeeOrders: () => void;
}) {
  const T = useT();
  const t = { ...T.common, ...T.customer };
  // The dish whose note is being written; forgotten once the sheet closes
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const bill = totalsFor(
    items.map((c) => ({ price: c.menuItem.price, quantity: c.quantity })),
    taxRate
  );

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(shown) => {
        if (!shown) setNoteFor(null);
      }}
    >
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 max-sm:pb-0">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle>{t.cartTitle}</DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 pb-5">
          <ul className="divide-y divide-border">
            {items.map((c) => (
              <li key={c.menuItem.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-start gap-2 text-base leading-snug font-medium text-foreground">
                      <VegMark isVeg={c.menuItem.isVeg} className="mt-[3px]" />
                      <span className="min-w-0 break-words">{c.menuItem.name}</span>
                    </p>
                    <p className="num mt-0.5 pl-6 text-[15px] text-[#55575e]">{price(c.menuItem.price * c.quantity)}</p>
                  </div>
                  <Stepper bin value={c.quantity} onChange={(n) => onQuantity(c.menuItem, n)} less={c.quantity === 1 ? `${t.remove} ${c.menuItem.name}` : t.oneLess(c.menuItem.name)} more={t.oneMore(c.menuItem.name)} />
                </div>
                {noteFor === c.menuItem.id || c.note ? (
                  <Input
                    id={`note-${c.menuItem.id}`}
                    aria-label={`${t.addNote}: ${c.menuItem.name}`}
                    placeholder={t.notePlaceholder}
                    maxLength={100}
                    autoFocus={!c.note}
                    value={c.note}
                    onChange={(e) => onNote(c.menuItem.id, e.target.value)}
                    className="mt-2"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setNoteFor(c.menuItem.id)}
                    className="ml-6 inline-flex min-h-11 items-center gap-1.5 rounded-md text-[15px] font-medium text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
                  >
                    <PencilLine className="size-4" /> {t.addNote}
                  </button>
                )}
              </li>
            ))}
          </ul>

          <dl className="space-y-1.5 border-t border-dashed border-input pt-4">
            {bill.tax > 0 && (
              <>
                <BillLine label={t.itemsTotal} amount={price(bill.subtotal)} />
                <BillLine label={t.tax(taxRate)} amount={price(bill.tax)} />
              </>
            )}
            <BillLine strong label={t.total} amount={price(bill.totalAmount)} />
          </dl>

          {ordered && (
            <button
              type="button"
              onClick={onSeeOrders}
              className="flex min-h-12 w-full items-center gap-3 rounded-lg bg-muted px-4 py-2 text-left text-[15px] text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
            >
              <ReceiptIndianRupee aria-hidden className="size-[18px] shrink-0 text-[#55575e]" />
              <span className="min-w-0 flex-1">
                {t.yourOrder(ordered.count)} · <span className="num font-semibold">{price(ordered.total)}</span>
              </span>
              <ArrowRight aria-hidden className="size-[18px] shrink-0 text-primary" />
            </button>
          )}

          {error && <Notice>{error}</Notice>}
        </div>

        {/* Always in reach, however long the order gets */}
        <div className="border-t border-border px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <Button size="lg" className="w-full" disabled={placing || items.length === 0} onClick={onPlace}>
            {placing ? t.sending : `${t.placeOrder} · ${price(bill.totalAmount)}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
