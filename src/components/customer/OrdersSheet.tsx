"use client";

import { MessageCircle, StickyNote } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VegMark } from "@/components/ui/veg-mark";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { BillLine } from "./CartSheet";
import type { TableStatus } from "./types";

/** What this phone has ordered so far, with the running bill. */
export function OrdersSheet({
  open,
  onOpenChange,
  orders,
  bill,
  phone,
  price,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orders: TableStatus["orders"];
  bill: TableStatus["bill"];
  /** Masked WhatsApp number the e-bill goes to */
  phone: string | null;
  price: (n: number) => string;
}) {
  const T = useT();
  const t = { ...T.common, ...T.customer };
  const count = orders.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.yourOrder(count)}</DialogTitle>
        </DialogHeader>

        {orders.map((o, idx) => (
          <section key={o.id} className="space-y-2.5">
            <h3 className="flex items-baseline justify-between gap-3 text-base font-semibold text-foreground">
              {t.orderN(idx + 1)}
              <span className={cn("text-[15px] font-medium", o.status === "SERVED" ? "text-success" : "text-warning")}>{t.status[o.status]}</span>
            </h3>
            <ul className="space-y-2">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-start gap-2.5 text-base text-foreground">
                  <span className="num w-7 shrink-0 text-right font-semibold">{i.quantity}×</span>
                  <VegMark isVeg={i.isVeg} className="mt-1" />
                  <span className="min-w-0 flex-1 break-words">
                    {i.name}
                    {i.specialInstructions && (
                      <span className="flex items-start gap-1.5 text-[15px] text-warning">
                        <StickyNote aria-hidden className="mt-[3px] size-4 shrink-0" /> {i.specialInstructions}
                      </span>
                    )}
                  </span>
                  <span className="num text-[#55575e]">{price(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {bill && bill.total > 0 && (
          <dl className="space-y-1.5 border-t border-dashed border-input pt-4">
            {bill.tax > 0 && (
              <>
                <BillLine label={t.itemsTotal} amount={price(bill.subtotal)} />
                <BillLine label={t.tax(bill.taxRate)} amount={price(bill.tax)} />
              </>
            )}
            <BillLine strong label={t.total} amount={price(bill.total)} />
          </dl>
        )}
        {phone && (
          <p className="flex items-start gap-2 text-[15px] text-[#55575e]">
            <MessageCircle aria-hidden className="mt-0.5 size-[18px] shrink-0 text-success" /> {t.verified(phone)}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
