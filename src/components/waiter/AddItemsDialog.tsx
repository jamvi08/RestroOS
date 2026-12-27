"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Stepper } from "@/components/ui/stepper";
import { VegMark } from "@/components/ui/veg-mark";
import { cn, errorText, formatPrice } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { send } from "./use-waiter-data";

type MenuItem = {
  id: string;
  name: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  categories?: { id: string; name: string } | null;
};

/** Waiter taps dishes for a customer who orders by voice ("do thali laga do"). */
export function AddItemsDialog({
  open,
  onOpenChange,
  tableId,
  tableNumber,
  currency,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tableId: string;
  tableNumber: string;
  currency: string;
  onAdded: () => void;
}) {
  const t = useT();
  const w = t.waiter;
  const [menu, setMenu] = useState<MenuItem[] | null>(null);
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<string | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || menu) return;
    fetch("/api/menu", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((items: MenuItem[]) => setMenu(items))
      .catch(() => setError(w.menuLoadFailed));
  }, [open, menu, w]);

  const groups = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const m of menu ?? []) {
      const key = m.categories?.name ?? t.common.other;
      map.set(key, [...(map.get(key) ?? []), m]);
    }
    return [...map.entries()];
  }, [menu, t]);

  // Typing searches the whole menu; the pills only narrow it down when nothing is typed
  const q = query.trim().toLowerCase();
  const shown = groups
    .filter(([name]) => q || !only || name === only)
    .map(([name, items]) => [name, items.filter((m) => !q || m.name.toLowerCase().includes(q))] as const)
    .filter(([, items]) => items.length > 0);

  const lines = Object.entries(qty).filter(([, n]) => n > 0);
  const count = lines.reduce((s, [, n]) => s + n, 0);
  const total = lines.reduce((s, [id, n]) => s + (menu?.find((m) => m.id === id)?.price ?? 0) * n, 0);
  const set = (id: string, n: number) => setQty((now) => ({ ...now, [id]: Math.max(0, Math.min(50, n)) }));

  const reset = () => {
    setQty({});
    setNote("");
    setQuery("");
    setOnly(null);
    setError(null);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await send(`/api/waiter/tables/${tableId}`, {
        action: "add-items",
        items: lines.map(([menuItemId, quantity]) => ({ menuItemId, quantity })),
        note,
      });
      reset();
      onAdded();
      onOpenChange(false);
    } catch (err) {
      setError(errorText(err, t.common.error));
    } finally {
      setBusy(false);
    }
  };

  const pill = (active: boolean) =>
    cn(
      "inline-flex h-11 shrink-0 items-center rounded-full border px-4 text-[15px] font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
      active ? "border-navy bg-navy text-white" : "border-border bg-white text-[#55575e]"
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[calc(100dvh-1.5rem)] flex-col gap-0 overflow-hidden p-0 max-sm:max-h-none max-sm:pb-0 sm:max-w-lg">
        <DialogHeader className="px-5 pt-5">
          <DialogTitle>{w.addTitle(tableNumber)}</DialogTitle>
        </DialogHeader>

        <div className="relative mx-5 mt-4">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input id="menu-search" type="search" aria-label={t.common.search} placeholder={t.common.search} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-11" />
        </div>
        {!q && groups.length > 1 && (
          <div className="hide-scrollbar fade-x mt-3 flex gap-2 overflow-x-auto px-5 pr-10">
            <button type="button" aria-pressed={!only} onClick={() => setOnly(null)} className={pill(!only)}>
              {t.dash.menu.all}
            </button>
            {groups.map(([name]) => (
              <button key={name} type="button" aria-pressed={only === name} onClick={() => setOnly(name)} className={pill(only === name)}>
                {name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pt-1 pb-6">
          {error && <Notice>{error}</Notice>}
          {!menu && !error && (
            <div role="status" aria-label={t.common.loading} className="space-y-2">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="skeleton block h-[68px] rounded-xl" />
              ))}
            </div>
          )}
          {menu && shown.length === 0 && <p className="py-10 text-center text-base text-muted-foreground">{w.noMatch(query)}</p>}

          {shown.map(([category, items]) => (
            <section key={category}>
              <h3 className="mb-1 text-[15px] font-semibold text-muted-foreground">{category}</h3>
              <ul className="divide-y divide-border">
                {items.map((m) => {
                  const n = qty[m.id] ?? 0;
                  return (
                    <li key={m.id} className={cn("flex min-h-[68px] items-center gap-3 py-2", !m.isAvailable && "opacity-60")}>
                      <VegMark isVeg={m.isVeg} />
                      <div className="min-w-0 flex-1">
                        <p className={cn("text-base leading-snug break-words text-foreground", n > 0 && "font-semibold")}>{m.name}</p>
                        <p className={cn("text-[15px]", m.isAvailable ? "num text-[#55575e]" : "font-medium text-destructive-strong")}>{m.isAvailable ? formatPrice(m.price, currency) : t.common.soldOut}</p>
                      </div>
                      {m.isAvailable &&
                        (n === 0 ? (
                          <button
                            type="button"
                            aria-label={`${t.common.add} ${m.name}`}
                            onClick={() => set(m.id, 1)}
                            className="h-[47px] min-w-[92px] rounded-lg border-[1.5px] border-primary/35 bg-white px-4 text-base font-semibold text-primary outline-none hover:border-primary hover:bg-primary-soft focus-visible:ring-3 focus-visible:ring-ring/35"
                          >
                            {t.common.addBtn}
                          </button>
                        ) : (
                          <Stepper value={n} onChange={(next) => set(m.id, next)} less={w.oneLess(m.name)} more={w.oneMore(m.name)} className="border-primary bg-primary-soft" />
                        ))}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <div className="space-y-3 bg-navy p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {count > 0 && (
            <Input
              id="order-note"
              aria-label={w.kitchenNote}
              placeholder={w.kitchenNote}
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              className="border-white/20 bg-white/10 text-white placeholder:text-[#c3c5d4] hover:border-white/40 focus-visible:border-marigold focus-visible:ring-marigold/25"
            />
          )}
          <Button variant="marigold" size="lg" className="w-full disabled:bg-white/10 disabled:text-[#c3c5d4]" disabled={busy || count === 0} onClick={submit}>
            {count > 0 && <Send />}
            {busy ? t.common.sending : count === 0 ? w.pickDishes : w.sendItems(count, formatPrice(total, currency))}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
