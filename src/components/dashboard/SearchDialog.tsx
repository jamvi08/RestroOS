"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Contact, CornerDownLeft, LayoutGrid, ReceiptIndianRupee, Search, Utensils, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/i18n/client";
import { cn, formatPrice } from "@/lib/utils";
import type { SearchResults } from "@/app/api/dashboard/search/route";

type Hit = { key: string; group: string; title: string; detail?: string; href: string; icon: LucideIcon };

/** ⌘K: jump to a page, dish, table, bill or customer. */
export function SearchDialog({
  open,
  onOpenChange,
  pages,
  currency,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: { name: string; href: string; icon: LucideIcon }[];
  currency: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="gap-0 p-0 max-sm:top-0 max-sm:bottom-auto max-sm:rounded-t-none max-sm:rounded-b-2xl max-sm:pb-0 max-sm:data-open:slide-in-from-top-6 sm:top-[14vh] sm:max-w-xl sm:translate-y-0">
        {/* Mounted only while open, so every search starts fresh */}
        <SearchBody pages={pages} currency={currency} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SearchBody({ pages, currency, close }: { pages: { name: string; href: string; icon: LucideIcon }[]; currency: string; close: () => void }) {
  const t = useT();
  const p = t.panel;
  const router = useRouter();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; results: SearchResults } | null>(null);
  const [active, setActive] = useState(0);
  const query = q.trim();

  useEffect(() => {
    if (!query) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/dashboard/search?q=${encodeURIComponent(query)}`, { signal: stop.signal });
        if (res.ok) setFound({ q: query, results: await res.json() });
      } catch {
        // Typed on, or offline: keep what's shown
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [query]);

  const hits = useMemo<Hit[]>(() => {
    const low = query.toLowerCase();
    const list: Hit[] = pages
      .filter((x) => !low || x.name.toLowerCase().includes(low))
      .map((x) => ({ key: x.href, group: p.pages, title: x.name, href: x.href, icon: x.icon }));
    if (!query || !found) return list;
    const r = found.results;
    return [
      ...r.tables.map((x) => ({ key: x.id, group: t.nav.tablesShort, title: t.common.table(x.tableNumber), detail: x.label || undefined, href: `/waiter/tables/${x.id}`, icon: LayoutGrid })),
      ...r.bills.map((x) => ({
        key: x.id,
        group: t.nav.bills,
        title: p.bill(x.billNumber),
        detail: `${t.common.table(x.tableNumber)} · ${formatPrice(x.totalAmount, currency)}`,
        href: `/dashboard/bills?bill=${x.billNumber}`,
        icon: ReceiptIndianRupee,
      })),
      ...r.dishes.map((x) => ({
        key: x.id,
        group: p.dishes,
        title: x.name,
        detail: x.isAvailable ? formatPrice(x.price, currency) : t.common.soldOut,
        href: `/dashboard/menu?q=${encodeURIComponent(x.name)}`,
        icon: Utensils,
      })),
      ...r.customers.map((x) => ({ key: x.id, group: t.nav.customers, title: `+91 ${x.phone}`, href: `/dashboard/customers?q=${x.phone}`, icon: Contact })),
      ...list,
    ];
  }, [query, found, pages, p, t, currency]);

  const at = Math.min(active, Math.max(0, hits.length - 1));
  const go = (hit?: Hit) => {
    if (!hit) return;
    close();
    router.push(hit.href);
  };

  return (
    <>
      <DialogTitle className="sr-only">{p.search}</DialogTitle>
      <div className="flex items-center gap-3 border-b border-border px-5">
        <Search className="size-5 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          value={q}
          role="combobox"
          aria-expanded
          aria-controls="search-hits"
          aria-activedescendant={hits[at] ? `hit-${at}` : undefined}
          aria-label={p.searchHint}
          placeholder={p.searchHint}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setActive((at + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % Math.max(1, hits.length));
            } else if (e.key === "Enter") {
              e.preventDefault();
              go(hits[at]);
            }
          }}
          className="h-16 min-w-0 flex-1 bg-transparent text-[17px] text-foreground outline-none placeholder:text-[#76787f]"
        />
      </div>
      <ul id="search-hits" role="listbox" aria-label={p.search} className="max-h-[52dvh] overflow-y-auto overscroll-contain p-2">
        {hits.length === 0 && <li className="px-4 py-10 text-center text-[15px] text-muted-foreground">{found?.q === query ? p.nothingFound(query) : t.common.loading}</li>}
        {hits.map((h, i) => (
          <li key={h.key} role="presentation">
            {(i === 0 || hits[i - 1].group !== h.group) && <p className="px-3 pt-3 pb-1 text-[13px] font-medium text-muted-foreground">{h.group}</p>}
            <div
              id={`hit-${i}`}
              role="option"
              aria-selected={i === at}
              onMouseMove={() => i !== at && setActive(i)}
              onClick={() => go(h)}
              className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 py-2", i === at && "bg-primary-soft")}
            >
              <h.icon className={cn("size-[18px] shrink-0", i === at ? "text-primary" : "text-muted-foreground")} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-foreground">{h.title}</span>
              {h.detail && <span className="shrink-0 text-sm text-muted-foreground">{h.detail}</span>}
              {i === at && <CornerDownLeft className="size-4 shrink-0 text-primary max-sm:hidden" />}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
