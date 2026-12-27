"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Search, Tag, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fieldStyles, Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { SegmentedButtons } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { VegMark } from "@/components/ui/veg-mark";
import { DishPhoto } from "@/components/dashboard/bits";
import { EmptyState, PageHeader } from "@/components/dashboard/PageHeader";
import { MenuForm } from "@/components/menu/MenuForm";
import { MENU_VIEWS, type MenuView } from "@/components/menu/views";
import { useT } from "@/i18n/client";
import { cn, errorText, formatPrice } from "@/lib/utils";
import { send } from "@/lib/send";

export type MenuCategory = { id: string; name: string };
export type MenuDish = {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  category: string;
  imageUrl: string;
  isVeg: boolean;
  isSpicy: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  /** Sold in the last 30 days */
  sold: number;
  /** On the menu for 30 days and nobody ordered it */
  quiet: boolean;
};

export function MenuBoard({ dishes, categories, currency, startView, startSearch }: { dishes: MenuDish[]; categories: MenuCategory[]; currency: string; startView: MenuView; startSearch: string }) {
  const t = useT();
  const m = t.dash.menu;
  const router = useRouter();
  const [view, setView] = useState<MenuView>(startView);
  const [search, setSearch] = useState(startSearch);
  const [category, setCategory] = useState("all");
  // What the switches say before the server has caught up
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<MenuDish | "new" | null>(null);
  const [namingCategory, setNamingCategory] = useState(false);

  const isOn = (d: MenuDish) => flipped[d.id] ?? d.isAvailable;
  const off = dishes.filter((d) => !isOn(d));
  const inView = (d: MenuDish, v: MenuView) => (v === "off" ? !isOn(d) : v === "nophoto" ? !d.imageUrl : v === "quiet" ? d.quiet : true);
  const counts = { all: dishes.length, off: off.length, nophoto: dishes.filter((d) => !d.imageUrl).length, quiet: dishes.filter((d) => d.quiet).length };
  const words = search.trim().toLowerCase();
  const shown = dishes.filter((d) => inView(d, view) && (category === "all" || d.categoryId === category) && (!words || d.name.toLowerCase().includes(words)));
  const groups = useMemo(() => {
    const byName = new Map<string, { id: string; name: string; dishes: MenuDish[] }>();
    for (const d of shown) {
      const g = byName.get(d.categoryId) ?? { id: d.categoryId, name: d.category, dishes: [] };
      g.dishes.push(d);
      byName.set(d.categoryId, g);
    }
    return [...byName.values()];
  }, [shown]);

  /** Switches dishes on or off at once on screen, and back again if it didn't save. */
  const flip = async (list: MenuDish[], on: boolean) => {
    setError(null);
    setFlipped((now) => ({ ...now, ...Object.fromEntries(list.map((d) => [d.id, on])) }));
    const results = await Promise.allSettled(list.map((d) => send(`/api/menu/${d.id}`, { isAvailable: on }, "PUT")));
    const failed = list.filter((_, i) => results[i].status === "rejected");
    if (failed.length > 0) {
      setFlipped((now) => ({ ...now, ...Object.fromEntries(failed.map((d) => [d.id, !on])) }));
      const first = results.find((r) => r.status === "rejected");
      setError(errorText(first?.reason, t.common.error));
    }
    router.refresh();
  };

  const pill = (active: boolean) =>
    cn(
      "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
      active ? "border-navy bg-navy text-white" : "border-border bg-card text-[#55575e] hover:border-input hover:text-foreground"
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title={m.title}
        description={dishes.length > 0 ? m.summary(dishes.length, categories.length) : undefined}
        actions={
          <>
            <Button variant="outline" onClick={() => setNamingCategory(true)}>
              <Tag /> {m.addCategory}
            </Button>
            <Button onClick={() => setEditing("new")}>
              <Plus /> {m.addDish}
            </Button>
          </>
        }
      />

      {error && <Notice>{error}</Notice>}

      {dishes.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title={m.noDishes}
          action={
            <Button onClick={() => setEditing("new")}>
              <Plus /> {m.firstDish}
            </Button>
          }
        />
      ) : (
        <>
          <section className="space-y-4 rounded-[22px] border border-white/70 bg-card p-4 shadow-panel md:rounded-2xl md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div className="min-w-0 flex-1 basis-64 space-y-2">
                <p className="text-[17px] font-semibold tracking-[-0.015em]">{m.onMenu(dishes.length - off.length, dishes.length)}</p>
                <div aria-hidden className="flex h-2.5 gap-0.5">
                  <span className="rounded-[4px] bg-[#148a5f] transition-[flex-grow] duration-500" style={{ flexGrow: dishes.length - off.length, flexBasis: 0 }} />
                  {off.length > 0 && <span className="rounded-[4px] bg-[#c23a28] transition-[flex-grow] duration-500" style={{ flexGrow: off.length, flexBasis: 0 }} />}
                </div>
              </div>
              {off.length > 1 && (
                <Button variant="outline-primary" size="sm" onClick={() => flip(off, true)}>
                  {m.allOn}
                </Button>
              )}
            </div>
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <div className="relative min-w-0 xl:flex-1">
                <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t.common.search} placeholder={t.common.search} className={cn(fieldStyles, "h-12 pr-4 pl-11")} />
              </div>
              <SegmentedButtons
                label={m.show}
                current={view}
                onChange={setView}
                options={MENU_VIEWS.filter((v) => v === "all" || v === view || counts[v] > 0).map((v) => ({
                  value: v,
                  label: `${{ all: m.all, off: t.common.soldOut, nophoto: m.noPhoto, quiet: m.quiet }[v]} ${counts[v]}`,
                }))}
              />
            </div>
          </section>

          {categories.length > 1 && (
            <div role="group" aria-label={t.dash.dish.category} className="hide-scrollbar fade-x -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0 md:[mask-image:none]">
              {[{ id: "all", name: m.all }, ...categories].map((c) => (
                <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={pill(category === c.id)}>
                  {c.name}
                </button>
              ))}
            </div>
          )}

          {shown.length === 0 ? (
            <EmptyState icon={Utensils} title={words ? t.panel.nothingFound(search.trim()) : m.noneHere} />
          ) : (
            groups.map((g) => (
              <section key={g.id} className="space-y-3">
                <h2 className="flex items-baseline gap-2.5 text-lg font-semibold tracking-[-0.015em]">
                  {g.name} <span className="num text-sm font-medium text-muted-foreground">{g.dishes.length}</span>
                </h2>
                <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {g.dishes.map((d) => {
                    const on = isOn(d);
                    return (
                      <li key={d.id} className="flex gap-3.5 rounded-[20px] border border-white/70 bg-card p-3 shadow-panel">
                        <button
                          type="button"
                          onClick={() => setEditing(d)}
                          aria-label={`${t.common.edit}: ${d.name}`}
                          className="relative size-[92px] shrink-0 overflow-hidden rounded-[14px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          <DishPhoto src={d.imageUrl} className={cn("size-full transition-[filter]", !on && "opacity-60 grayscale")} />
                          {!on && <span className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-navy px-1 py-0.5 text-center text-xs font-semibold text-white">{t.common.soldOut}</span>}
                        </button>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start gap-2">
                            <VegMark isVeg={d.isVeg} className="mt-[3px]" />
                            <h3 className="min-w-0 flex-1 text-base leading-snug font-semibold text-foreground">{d.name}</h3>
                            <span className="num shrink-0 text-base font-semibold text-foreground">{formatPrice(d.price, currency)}</span>
                          </div>
                          <p className={cn("mt-0.5 text-[13px]", d.quiet ? "font-medium text-warning" : "text-muted-foreground")}>
                            {d.quiet ? m.quiet : m.sold(d.sold)}
                            {d.isSpicy && <span className="font-normal text-muted-foreground"> · {t.common.spicy}</span>}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                            <Switch checked={on} onChange={(next) => flip([d], next)} label={d.name} onText={t.common.available} offText={t.common.soldOut} />
                            <Button variant="ghost" size="icon-sm" aria-label={`${t.common.edit} ${d.name}`} onClick={() => setEditing(d)}>
                              <Pencil />
                            </Button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </>
      )}

      {editing && (
        <MenuForm
          dish={editing === "new" ? null : { ...editing, isAvailable: isOn(editing) }}
          startCategory={category === "all" ? undefined : category}
          categories={categories}
          currency={currency}
          onClose={() => setEditing(null)}
          onSaved={(id, on) => {
            setFlipped((now) => ({ ...now, [id]: on }));
            setEditing(null);
            router.refresh();
          }}
        />
      )}
      {namingCategory && (
        <CategoryDialog
          onClose={() => setNamingCategory(false)}
          onSaved={() => {
            setNamingCategory(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function CategoryDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const t = useT();
  const m = t.dash.menu;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
    if (!name) return;
    setBusy(true);
    setError(null);
    try {
      await send("/api/categories", { name });
      onSaved();
    } catch (err) {
      setError(errorText(err, m.categoryFailed));
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m.addCategory}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="flex flex-col gap-5">
          {error && <Notice>{error}</Notice>}
          <div className="space-y-2">
            <Label htmlFor="category-name">{m.categoryName}</Label>
            <Input id="category-name" name="name" placeholder={m.categoryExample} maxLength={60} required autoFocus />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
