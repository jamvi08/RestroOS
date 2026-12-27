"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { VegMark } from "@/components/ui/veg-mark";
import { cn, errorText, formatPrice } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { SoundBanner } from "./SoundBanner";
import { send, useBoard } from "./use-waiter-data";
import { WaiterHeader, type WaiterHeaderInfo } from "./WaiterHeader";

type MenuItem = {
  id: string;
  name: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  categories?: { name: string } | null;
};

/** "Dal khatam": mark dishes sold out so customers can't order them from the QR menu. */
export function WaiterMenu({ header, currency }: { header: WaiterHeaderInfo; currency: string }) {
  const t = useT();
  // Guests may call while the waiter is on this screen
  const board = useBoard();
  const [menu, setMenu] = useState<MenuItem[] | null>(null);
  /** Sold out when the page opened: listed first, and a row never jumps away under the thumb */
  const [offFirst, setOffFirst] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/menu", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((items: MenuItem[]) => {
        setMenu(items);
        setOffFirst(new Set(items.filter((m) => !m.isAvailable).map((m) => m.id)));
      })
      .catch(() => setError(t.waiter.menuLoadFailed));
  }, [t]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (menu ?? []).filter((m) => !q || m.name.toLowerCase().includes(q));
    const map = new Map<string, MenuItem[]>();
    const put = (key: string, m: MenuItem) => map.set(key, [...(map.get(key) ?? []), m]);
    list.filter((m) => offFirst.has(m.id)).forEach((m) => put(t.common.soldOut, m));
    list.filter((m) => !offFirst.has(m.id)).forEach((m) => put(m.categories?.name ?? t.common.other, m));
    return [...map.entries()];
  }, [menu, offFirst, query, t]);

  const toggle = async (item: MenuItem) => {
    setBusyId(item.id);
    setError(null);
    try {
      await send(`/api/menu/${item.id}`, { isAvailable: !item.isAvailable }, "PUT");
      setMenu((m) => m?.map((x) => (x.id === item.id ? { ...x, isAvailable: !x.isAvailable } : x)) ?? null);
    } catch (err) {
      setError(errorText(err, t.common.error));
    } finally {
      setBusyId(null);
    }
  };

  const soldOutCount = (menu ?? []).filter((m) => !m.isAvailable).length;

  return (
    <div className="min-h-dvh">
      <WaiterHeader {...header} waiting={board.data?.alerts.filter((a) => a.status === "OPEN").length} />
      <main className="mx-auto max-w-3xl space-y-5 px-4 pt-5 pb-32">
        <SoundBanner />
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] text-foreground">{t.waiter.soldOutTitle}</h1>
            {soldOutCount > 0 && <Chip tone="red">{t.waiter.soldOutCount(soldOutCount)}</Chip>}
          </div>
          <p className="mt-1 text-base text-[#55575e]">{t.waiter.soldOutHint}</p>
        </div>

        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input id="soldout-search" type="search" aria-label={t.common.search} placeholder={t.common.search} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-11" />
        </div>

        {error && <Notice>{error}</Notice>}
        {!menu && !error && (
          <div role="status" aria-label={t.common.loading} className="space-y-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="skeleton block h-[72px] rounded-xl" />
            ))}
          </div>
        )}
        {menu && groups.length === 0 && query && <p className="py-10 text-center text-base text-muted-foreground">{t.waiter.noMatch(query)}</p>}

        {groups.map(([name, items]) => (
          <section key={name}>
            <h2 className="mb-2 text-[17px] font-semibold tracking-[-0.01em] text-foreground">{name}</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-[22px] border border-white/70 bg-card shadow-panel">
              {items.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={m.isAvailable}
                    aria-label={`${m.name}: ${m.isAvailable ? t.common.available : t.common.soldOut}`}
                    disabled={busyId === m.id}
                    onClick={() => toggle(m)}
                    className={cn(
                      "flex min-h-[72px] w-full items-center gap-3 px-4 py-2.5 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/35 focus-visible:ring-inset disabled:opacity-60",
                      !m.isAvailable && "bg-destructive-soft/60"
                    )}
                  >
                    <VegMark isVeg={m.isVeg} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-snug font-medium break-words text-foreground">{m.name}</span>
                      <span className="num text-[15px] text-[#55575e]">{formatPrice(m.price, currency)}</span>
                    </span>
                    <span className={cn("text-sm font-semibold", m.isAvailable ? "text-success" : "text-destructive-strong")}>{m.isAvailable ? t.common.available : t.common.soldOut}</span>
                    <span aria-hidden className={cn("relative inline-flex h-7 w-[50px] shrink-0 items-center rounded-full transition-colors", m.isAvailable ? "bg-success" : "bg-[#b3aa99]")}>
                      <span className={cn("absolute left-0.5 size-6 rounded-full bg-white shadow-sm transition-transform", m.isAvailable && "translate-x-[22px]")} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
