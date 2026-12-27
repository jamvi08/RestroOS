"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Banknote, Check, MessageCircle, Plus, Smartphone, StickyNote, UtensilsCrossed } from "lucide-react";
import { EmptyState } from "@/components/dashboard/PageHeader";
import { DotText } from "@/components/spice/DotText";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { Stepper } from "@/components/ui/stepper";
import { VegMark } from "@/components/ui/veg-mark";
import { cn, errorText, formatPrice } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { AddItemsDialog } from "./AddItemsDialog";
import { AlertCard } from "./AlertCard";
import { STATE_TONE } from "./labels";
import { SoundBanner } from "./SoundBanner";
import { minutesAgo, send, useBoard, usePoll } from "./use-waiter-data";

type Item = { id: string; name: string; quantity: number; price: number; isVeg: boolean; specialInstructions: string | null };
type Order = {
  id: string;
  status: "RECEIVED" | "PREPARING" | "READY" | "SERVED";
  subtotal: number;
  tax: number;
  totalAmount: number;
  customerNotes: string | null;
  /** null = customer's QR order nobody has tapped "Got it" on yet */
  seenAt: string | null;
  createdAt: string;
  order_items: Item[];
};
type Detail = {
  table: { id: string; tableNumber: string; label: string | null; capacity: number };
  orders: Order[];
  requests: { id: string; type: "CALL_WAITER" | "WATER" | "BILL"; status: "OPEN" | "ACKNOWLEDGED"; createdAt: string }[];
  bill: { subtotal: number; tax: number; total: number };
  taxRate: number;
  phoneConnected: boolean;
  customerPhone: string | null;
};

function Note({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-start gap-1.5 text-[15px] font-semibold text-warning">
      <StickyNote aria-hidden className="mt-[3px] size-4 shrink-0" /> <span className="min-w-0 break-words">{children}</span>
    </span>
  );
}

/** `startPaying`: came from "Take payment" on the board, so open that right away. */
export function WaiterTable({ tableId, currency, startPaying }: { tableId: string; currency: string; startPaying: boolean }) {
  const router = useRouter();
  const t = useT();
  const w = t.waiter;
  const { data, error, fetchedAt, refresh } = usePoll<Detail>(`/api/waiter/tables/${tableId}`);
  // Keep watching the rest of the floor while this table is open
  const board = useBoard();
  const { confirm, confirmDialog } = useConfirm();
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState(startPaying);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const price = (n: number) => formatPrice(n, currency);
  const otherAlerts = board.data?.alerts.filter((a) => a.tableId !== tableId && a.status === "OPEN").length ?? 0;
  const state = board.data?.tables.find((x) => x.id === tableId)?.state;

  const act = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setActionError(null);
    try {
      await fn();
      await refresh();
      void board.refresh();
    } catch (err) {
      setActionError(errorText(err, t.common.error));
    } finally {
      setBusy(null);
    }
  };

  const changeQty = async (item: Item, quantity: number) => {
    if (quantity === 0 && !(await confirm({ title: w.removeConfirm(item.name), yes: t.common.remove, danger: true }))) return;
    await act(`item:${item.id}`, () => send(`/api/waiter/order-items/${item.id}`, { quantity }, "PATCH"));
  };

  const cancelOrder = async (o: Order) => {
    if (!(await confirm({ title: w.cancelConfirm(price(o.totalAmount)), yes: w.cancelOrder, no: t.common.no, danger: true }))) return;
    await act(`cancel:${o.id}`, () => send(`/api/waiter/orders/${o.id}`, { action: "cancel" }));
  };

  const changePhone = async () => {
    if (!(await confirm({ title: w.changePhoneConfirm, yes: t.common.yes, no: t.common.no }))) return;
    await act("reset-phone", () => send(`/api/waiter/tables/${tableId}`, { action: "reset-phone" }));
  };

  const pay = async (method: "CASH" | "UPI") => {
    setBusy("pay");
    setActionError(null);
    try {
      await send(`/api/waiter/tables/${tableId}`, { action: "pay", method });
      // Stay "busy" until the board is on screen, so nobody taps twice
      router.push("/waiter");
    } catch (err) {
      setActionError(errorText(err, t.common.error));
      setBusy(null);
      void refresh();
    }
  };

  if (!data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg text-[#55575e]">{error ?? t.common.loading}</p>
        <Link href="/waiter" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary">
          <ArrowLeft className="size-5" /> {t.auth.backToTables}
        </Link>
      </div>
    );
  }

  const { orders, bill } = data;
  const hasBill = orders.length > 0;
  const tableName = t.common.table(data.table.tableNumber);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 rounded-b-[22px] bg-navy text-white shadow-float">
        <div className="mx-auto flex h-[68px] max-w-3xl items-center gap-1.5 pr-4 pl-2">
          <Link href="/waiter" aria-label={t.auth.backToTables} className="inline-flex size-12 shrink-0 items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-marigold/70">
            <ArrowLeft className="size-6" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[22px] leading-tight font-semibold tracking-[-0.02em]">{tableName}</h1>
            <p className="truncate text-sm text-[#b4b6c6]">
              {t.common.seats(data.table.capacity)}
              {data.table.label ? ` · ${data.table.label}` : ""}
            </p>
          </div>
          {state && <Chip tone={STATE_TONE[state]}>{w.state[state]}</Chip>}
        </div>
        {otherAlerts > 0 && (
          <div className="mx-auto max-w-3xl px-3 pb-3">
            <Link href="/waiter" className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-marigold px-4 text-base font-semibold text-navy outline-none focus-visible:ring-4 focus-visible:ring-marigold/40">
              {w.otherTables(otherAlerts)} <ArrowRight className="size-5 shrink-0" />
            </Link>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-5 pb-36">
        <SoundBanner />
        {error && <Notice tone="info">{error}</Notice>}
        {actionError && !paying && <Notice>{actionError}</Notice>}

        {data.requests.map((r) => (
          <AlertCard
            key={r.id}
            alert={{ ...r, kind: "REQUEST", tableId, tableNumber: data.table.tableNumber }}
            now={fetchedAt}
            onChange={() => {
              void refresh();
              void board.refresh();
            }}
            showTable={false}
          />
        ))}

        {/* Everything ordered: QR orders go straight to the kitchen, new ones are highlighted until someone taps "Got it" */}
        {!hasBill ? (
          <EmptyState icon={UtensilsCrossed} title={w.nothingOrdered} />
        ) : (
          orders.map((o, idx) => (
            <article key={o.id} className={cn("rounded-[22px] border p-4 shadow-panel", o.seenAt ? "border-white/70 bg-card" : "border-marigold bg-marigold-soft")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg leading-tight font-semibold tracking-[-0.015em] text-foreground">{o.seenAt ? w.orderN(idx + 1) : w.newOrder}</h2>
                  <p className="mt-0.5 text-[15px] text-[#55575e]">
                    <span className={cn("font-medium", o.status === "SERVED" ? "text-success" : "text-warning")}>{w.orderStatus[o.status]}</span> · {minutesAgo(o.createdAt, fetchedAt, t.time)}
                  </p>
                </div>
                {!o.seenAt ? (
                  <Button disabled={busy !== null} onClick={() => act(`seen:${o.id}`, () => send(`/api/waiter/orders/${o.id}`, { action: "seen" }))}>
                    <Check /> {w.gotIt}
                  </Button>
                ) : (
                  o.status !== "SERVED" && (
                    <Button variant="outline" disabled={busy !== null} onClick={() => act(`served:${o.id}`, () => send(`/api/waiter/orders/${o.id}`, { action: "served" }))}>
                      <Check /> {w.served}
                    </Button>
                  )
                )}
              </div>
              {o.customerNotes && (
                <div className="mt-3">
                  <Note>{o.customerNotes}</Note>
                </div>
              )}
              <ul className={cn("mt-3 divide-y border-t border-dashed border-input", o.seenAt ? "divide-border" : "divide-[#ecd597]")}>
                {o.order_items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-2.5">
                    <VegMark isVeg={i.isVeg} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-snug break-words text-foreground">{i.name}</span>
                      {i.specialInstructions && <Note>{i.specialInstructions}</Note>}
                      <span className="num text-[15px] text-[#55575e]">{price(i.price * i.quantity)}</span>
                    </span>
                    <Stepper bin value={i.quantity} onChange={(n) => void changeQty(i, n)} less={i.quantity === 1 ? `${t.common.remove} ${i.name}` : w.oneLess(i.name)} more={w.oneMore(i.name)} disabled={busy !== null} />
                  </li>
                ))}
              </ul>
              {o.status !== "SERVED" && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void cancelOrder(o)}
                  className="-mb-1.5 inline-flex min-h-11 items-center rounded-md text-[15px] font-semibold text-destructive-strong outline-none hover:underline focus-visible:ring-3 focus-visible:ring-destructive/30"
                >
                  {w.cancelOrder}
                </button>
              )}
            </article>
          ))
        )}

        {hasBill && (
          <section className="drop-shadow-[0_16px_18px_rgb(20_23_43/0.14)]">
            <div className="torn rounded-t-[22px] bg-card px-5 pt-5 pb-8">
              <h2 className="text-lg font-semibold tracking-[-0.015em] text-foreground">{w.bill}</h2>
              <dl className="num mt-3 space-y-1.5 text-base">
                <div className="flex justify-between gap-3 text-[#55575e]">
                  <dt className="font-sans">{t.common.itemsTotal}</dt>
                  <dd>{price(bill.subtotal)}</dd>
                </div>
                {bill.tax > 0 && (
                  <div className="flex justify-between gap-3 text-[#55575e]">
                    <dt className="font-sans">{t.common.tax(data.taxRate)}</dt>
                    <dd>{price(bill.tax)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3 border-t border-dashed border-input pt-2.5 text-xl font-semibold text-foreground">
                  <dt className="font-sans">{t.common.total}</dt>
                  <dd>{price(bill.total)}</dd>
                </div>
              </dl>
            </div>
          </section>
        )}

        {data.phoneConnected && (
          <div className="flex items-center gap-3 rounded-xl border border-white/70 bg-card/80 py-2 pr-2 pl-4">
            <Smartphone aria-hidden className="size-5 shrink-0 text-success" />
            <p className="min-w-0 flex-1 text-[15px] font-medium text-foreground">
              {w.customerPhone}
              {data.customerPhone && <span className="num block text-sm font-normal text-[#55575e]">{data.customerPhone}</span>}
            </p>
            <Button variant="ghost" className="text-primary" disabled={busy !== null} onClick={() => void changePhone()}>
              {w.changePhone}
            </Button>
          </div>
        )}
      </main>

      <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl gap-2 rounded-[22px] bg-navy p-2 shadow-float">
        <Button variant={hasBill ? "navy" : "marigold"} size="lg" className={cn("flex-1 rounded-[15px] px-3", hasBill && "bg-white/10 hover:bg-white/15")} onClick={() => setAdding(true)}>
          <Plus /> {w.addItems}
        </Button>
        {hasBill && (
          <Button
            variant="marigold"
            size="lg"
            className="flex-1 flex-col gap-0 rounded-[15px] px-3"
            onClick={() => {
              setActionError(null);
              setPaying(true);
            }}
          >
            <span className="text-sm leading-tight font-medium">{w.takePayment}</span>
            <span className="num text-lg leading-tight font-semibold">{price(bill.total)}</span>
          </Button>
        )}
      </div>

      <Dialog open={paying && hasBill} onOpenChange={(open) => busy !== "pay" && setPaying(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tableName} · {w.bill}
            </DialogTitle>
            <DialogDescription>{w.howPaid}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-1 text-foreground">
            {/* Money to collect: no printing effect, a half-drawn amount could be misread */}
            <DotText value={price(bill.total)} className="h-11 [animation:none]!" />
          </div>
          {actionError && <Notice>{actionError}</Notice>}
          <div className="grid grid-cols-2 gap-3">
            {[
              { method: "CASH" as const, label: w.paidCash, Icon: Banknote, cls: "spice-patta" },
              { method: "UPI" as const, label: w.paidUpi, Icon: Smartphone, cls: "spice-neel" },
            ].map((x) => (
              <button
                key={x.method}
                type="button"
                disabled={busy !== null}
                onClick={() => void pay(x.method)}
                className={cn("spice flex min-h-28 flex-col items-start justify-between rounded-xl p-4 text-left text-lg font-semibold outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:opacity-50", x.cls)}
              >
                <x.Icon className="size-7" />
                {x.label}
              </button>
            ))}
          </div>
          {data.customerPhone && (
            <p className="flex items-start gap-2 text-[15px] text-[#55575e]">
              <MessageCircle aria-hidden className="mt-0.5 size-[18px] shrink-0 text-success" />
              {w.eBillTo(data.customerPhone)}
            </p>
          )}
        </DialogContent>
      </Dialog>

      <AddItemsDialog
        open={adding}
        onOpenChange={setAdding}
        tableId={tableId}
        tableNumber={data.table.tableNumber}
        currency={currency}
        onAdded={() => {
          void refresh();
          void board.refresh();
        }}
      />
      {confirmDialog}
    </div>
  );
}
