"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BellRing, ChevronRight, CircleCheck, CookingPot, Footprints, Loader2, Lock, MessageCircle, Search, UtensilsCrossed } from "lucide-react";
import { VegMark } from "@/components/ui/veg-mark";
import { LangPicker, useT } from "@/i18n/client";
import { centerInRow, scrollBehavior } from "@/lib/scroll";
import { errorCode, send } from "@/lib/send";
import { usePoll } from "@/lib/use-poll";
import { cn, errorText, formatPrice } from "@/lib/utils";
import { CartSheet } from "./CartSheet";
import { DishCard, PopularCard } from "./DishCard";
import { HelpSheet } from "./HelpSheet";
import { OrdersSheet } from "./OrdersSheet";
import { PaidCard } from "./PaidCard";
import type { CartItem, Category, MenuItem, MenuRestaurant, RequestType, TableStatus } from "./types";
import { VerifyPhone } from "./VerifyPhone";

const SKIPPED_KEY = "restro.skipVerify";

/** The menu a guest sees after scanning the QR on the table. */
export function MenuDisplay({
  restaurant,
  slug,
  token,
  tableNumber,
  categories,
  menuItems,
}: {
  restaurant: MenuRestaurant;
  slug: string;
  token: string;
  tableNumber: string;
  categories: Category[];
  menuItems: MenuItem[];
}) {
  const T = useT();
  const t = { ...T.common, ...T.customer };

  const [active, setActive] = useState(categories[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [sheet, setSheet] = useState<"cart" | "help" | "orders" | "verify" | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [justSent, setJustSent] = useState(false);
  const [helpBusy, setHelpBusy] = useState<RequestType | null>(null);
  const [helpError, setHelpError] = useState<string | null>(null);
  // Guest closed the WhatsApp sheet this visit: don't pop it up again by itself
  const [verifySkipped, setVerifySkipped] = useState(false);
  const [orderAfterVerify, setOrderAfterVerify] = useState(false);

  const status = usePoll<TableStatus>(`/api/public/table?slug=${encodeURIComponent(slug)}&token=${encodeURIComponent(token)}`, 8000);
  const canOrder = (status.data?.access ?? "FREE") !== "TAKEN";
  const orders = status.data?.orders ?? [];
  const requests = status.data?.requests ?? [];
  const paid = status.data?.paid ?? null;
  const orderedCount = orders.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0);
  const billTotal = status.data?.bill?.total ?? 0;
  const price = (n: number) => formatPrice(n, restaurant.currency);
  const phone = status.data?.customer?.phone ?? null;
  const askNumber = restaurant.customerOtp !== "OFF" && canOrder && status.data !== null && !phone && !paid;

  // Right after the scan: ask for the WhatsApp number once (unless skipped earlier this visit)
  useEffect(() => {
    let skipped = false;
    try {
      skipped = sessionStorage.getItem(SKIPPED_KEY) === slug;
    } catch {
      // storage blocked: ask once per page load
    }
    if (skipped) {
      setVerifySkipped(true);
      return;
    }
    if (askNumber && !verifySkipped) setSheet((now) => now ?? "verify");
    // Only when the first table status arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askNumber]);

  useEffect(() => {
    if (!justSent) return;
    const timer = setTimeout(() => setJustSent(false), 6000);
    return () => clearTimeout(timer);
  }, [justSent]);

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => menuItems.filter((i) => (!vegOnly || i.isVeg) && (!q || i.name.toLowerCase().includes(q) || i.description?.toLowerCase().includes(q))), [menuItems, vegOnly, q]);
  const sections = categories.map((c) => ({ ...c, items: shown.filter((i) => i.categoryId === c.id) })).filter((c) => c.items.length > 0);
  const popular = q ? [] : shown.filter((i) => i.isBestseller && i.isAvailable).slice(0, 10);
  const sectionKey = sections.map((s) => s.id).join();

  // Light up the category being read, and keep its pill on screen
  const pillRow = useRef<HTMLDivElement>(null);
  const jumping = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Above the pills: until they stick to the top, they need no background and the first category is the one in view
  const beforePills = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!beforePills.current) return;
    const seen = new IntersectionObserver(([e]) => {
      const past = !e.isIntersecting && e.boundingClientRect.top < 0;
      setStuck(past);
      if (!past && !jumping.current) setActive(sectionKey.split(",")[0]);
    });
    seen.observe(beforePills.current);
    return () => seen.disconnect();
  }, [sectionKey]);
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit && !jumping.current) setActive((hit.target as HTMLElement).dataset.category ?? "");
      },
      { rootMargin: "-88px 0px -78% 0px" }
    );
    document.querySelectorAll("[data-category]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [sectionKey]);
  useEffect(() => {
    centerInRow(pillRow.current, pillRow.current?.querySelector<HTMLElement>(`[data-pill="${active}"]`));
  }, [active]);

  const jumpTo = (id: string) => {
    setActive(id);
    if (jumping.current) clearTimeout(jumping.current);
    jumping.current = setTimeout(() => (jumping.current = null), 900);
    document.getElementById(`category-${id}`)?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };

  const setQuantity = (item: MenuItem, quantity: number) =>
    setCart(({ [item.id]: current, ...rest }) => (quantity <= 0 ? rest : { ...rest, ...(current ? { [item.id]: { ...current, quantity } } : { [item.id]: { menuItem: item, quantity, note: "" } }) }));
  const setNote = (id: string, note: string) => setCart((now) => (now[id] ? { ...now, [id]: { ...now[id], note } } : now));

  // Same order as the menu, so lines don't jump about while tapping + and −
  const cartItems = menuItems.flatMap((i) => (cart[i.id] ? [cart[i.id]] : []));
  const cartCount = cartItems.reduce((s, c) => s + c.quantity, 0);
  const cartTotal = cartItems.reduce((s, c) => s + c.menuItem.price * c.quantity, 0);

  // "Another phone owns this table" gets the longer two-part explanation
  const failText = (err: unknown) => (errorCode(err) === "TABLE_TAKEN" ? `${t.takenTitle}. ${t.takenText}` : errorText(err, t.error));

  const verifyFirst = () => {
    setOrderAfterVerify(true);
    setSheet("verify");
  };

  const placeOrder = async () => {
    // Restaurant wants a verified number before the first order
    if (restaurant.customerOtp === "REQUIRED" && !phone) return verifyFirst();
    setPlacing(true);
    setPlaceError(null);
    try {
      await send("/api/public/orders", { slug, token, items: cartItems.map((c) => ({ menuItemId: c.menuItem.id, quantity: c.quantity, note: c.note })) });
      setCart({});
      setSheet(null);
      setJustSent(true);
    } catch (err) {
      if (errorCode(err) === "VERIFY_PHONE") return verifyFirst();
      setPlaceError(failText(err));
    } finally {
      setPlacing(false);
      void status.refresh();
    }
  };

  const onVerifyOpenChange = (open: boolean) => {
    if (open) return setSheet("verify");
    setSheet(null);
    setOrderAfterVerify(false);
    setVerifySkipped(true);
    try {
      sessionStorage.setItem(SKIPPED_KEY, slug);
    } catch {
      // not critical
    }
  };

  const onVerified = async () => {
    setSheet(null);
    await status.refresh();
    if (orderAfterVerify) {
      setOrderAfterVerify(false);
      setSheet("cart");
    }
  };

  const askFor = async (type: RequestType) => {
    setHelpBusy(type);
    setHelpError(null);
    try {
      await send("/api/public/requests", { slug, token, type });
      setSheet(null);
    } catch (err) {
      setHelpError(failText(err));
    } finally {
      setHelpBusy(null);
      void status.refresh();
    }
  };

  const openCart = () => {
    setPlaceError(null);
    setSheet("cart");
  };

  const pill = (on: boolean) =>
    cn(
      "inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-base font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
      on ? "border-navy bg-navy text-white" : "border-white/70 bg-card text-[#3f4148]"
    );
  const dish = (item: MenuItem) => ({
    item,
    price: price(item.price),
    quantity: cart[item.id]?.quantity ?? 0,
    canOrder,
    onChange: (n: number) => setQuantity(item, n),
  });

  const allServed = orders.length > 0 && orders.every((o) => o.status === "SERVED");
  const cooking = orders.filter((o) => o.status !== "SERVED").at(-1);
  const wideBar = cartCount > 0 || orders.length > 0 || requests.length > 0 || justSent;

  return (
    <div className="min-h-dvh pb-44">
      <header className="rounded-b-2xl bg-navy text-white">
        <div className="mx-auto max-w-4xl px-4 pt-4 pb-5">
          <div className="flex items-center gap-3.5">
            <span aria-hidden className="inline-flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-marigold text-2xl font-bold text-navy">
              {restaurant.logo ? <img src={restaurant.logo} alt="" className="size-full object-cover" /> : [...restaurant.name][0]?.toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="line-clamp-2 text-[22px] leading-[1.15] font-semibold tracking-[-0.025em]">{restaurant.name}</h1>
              <p className="mt-1 text-base font-medium text-marigold">{t.table(tableNumber)}</p>
            </div>
            <LangPicker compact className="border-white/15 bg-white/10 text-white hover:border-white/30 hover:bg-white/15" />
          </div>
          {menuItems.length > 8 && (
            <div className="relative mt-4">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#5f6169]" />
              <input
                type="search"
                aria-label={t.search}
                placeholder={t.search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-[52px] w-full rounded-xl bg-white pr-4 pl-12 text-[17px] text-foreground outline-none placeholder:text-[#6b6d75] focus-visible:ring-4 focus-visible:ring-marigold/60"
              />
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-3 px-4 pt-4 empty:hidden">
        {paid && <PaidCard slug={slug} token={token} canRate={paid.canRate} />}

        {/* Another phone owns this table: read-only menu */}
        {!canOrder && (
          <div role="status" className="flex gap-3.5 rounded-[22px] border border-white/70 bg-card p-4 shadow-panel">
            <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-[#55575e]">
              <Lock className="size-5" />
            </span>
            <div>
              <p className="text-[17px] leading-snug font-semibold text-foreground">{t.takenTitle}</p>
              <p className="mt-0.5 text-base text-[#55575e]">{t.takenText}</p>
            </div>
          </div>
        )}

        {/* Skipped the WhatsApp sheet earlier: a quiet way back to it */}
        {askNumber && verifySkipped && (
          <button
            type="button"
            onClick={() => setSheet("verify")}
            className="flex min-h-[52px] w-full items-center gap-3 rounded-xl bg-success-soft px-4 text-left text-base font-medium text-[#17663a] outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
          >
            <MessageCircle aria-hidden className="size-5 shrink-0" />
            <span className="flex-1">{t.verifyTitle}</span>
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </button>
        )}
      </div>

      {/* Stays at the top while scrolling */}
      <div ref={beforePills} aria-hidden className="mt-1 h-px" />
      <div className={cn("sticky top-0 z-20 transition-colors", stuck && "bg-background shadow-[0_1px_0_var(--border)]")}>
        <div ref={pillRow} className="hide-scrollbar relative mx-auto flex max-w-4xl gap-2 overflow-x-auto px-4 py-3 lg:fade-x">
          <button type="button" onClick={() => setVegOnly((v) => !v)} aria-pressed={vegOnly} className={cn(pill(false), vegOnly && "border-veg bg-success-soft font-semibold text-[#17663a]")}>
            <VegMark isVeg />
            {t.vegOnly}
          </button>
          {!q &&
            sections.map((c) => (
              <button key={c.id} type="button" data-pill={c.id} onClick={() => jumpTo(c.id)} aria-current={active === c.id ? "true" : undefined} className={pill(active === c.id)}>
                {c.name}
              </button>
            ))}
        </div>
      </div>

      <main className="mx-auto max-w-4xl space-y-9 pt-2">
        {popular.length > 1 && (
          <section>
            <h2 className="px-4 text-[22px] font-semibold tracking-[-0.025em] text-foreground">{t.popular}</h2>
            <div className="hide-scrollbar mt-3.5 -mb-6 flex snap-x scroll-px-4 items-stretch gap-3 overflow-x-auto px-4 pb-7 lg:fade-x">
              {popular.map((item) => (
                <PopularCard key={item.id} {...dish(item)} />
              ))}
            </div>
          </section>
        )}

        {sections.map((c) => (
          <section key={c.id} id={`category-${c.id}`} data-category={c.id} className="scroll-mt-20 px-4">
            <h2 className="flex items-baseline gap-2.5 text-[22px] font-semibold tracking-[-0.025em] text-foreground">
              {c.name} <span className="num text-[15px] font-normal text-[#55575e]">{c.items.length}</span>
            </h2>
            <div className="mt-3.5 grid gap-3 md:grid-cols-2">
              {c.items.map((item) => (
                <DishCard key={item.id} {...dish(item)} />
              ))}
            </div>
          </section>
        ))}

        {sections.length === 0 && (
          <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
            <span aria-hidden className="inline-flex size-14 items-center justify-center rounded-xl bg-card text-[#55575e]">
              <UtensilsCrossed className="size-6" />
            </span>
            <p className="max-w-xs text-lg font-medium text-foreground">{q ? T.waiter.noMatch(query.trim()) : vegOnly ? t.noVeg : t.emptyMenu}</p>
          </div>
        )}
      </main>

      {/* One bar at the thumb: what's been asked for, help, and the order */}
      {canOrder && (
        <div className={cn("pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto", wideBar ? "max-w-xl" : "max-w-4xl")}>
          <div className={cn("pointer-events-auto bg-navy text-white shadow-float", wideBar ? "rounded-[22px] p-2" : "w-fit rounded-full")}>
            <div role="status" className="empty:hidden">
              {(requests.length > 0 || justSent) && (
                <ul className="space-y-1.5 px-2.5 pt-1.5 pb-3 text-[15px] font-medium">
                  {justSent && (
                    <li className="flex items-center gap-2.5">
                      <CircleCheck aria-hidden className="size-[18px] shrink-0 text-go" /> {t.orderSent}
                    </li>
                  )}
                  {requests.map((r) => (
                    <li key={r.id} className="flex items-center gap-2.5">
                      {r.status === "ACKNOWLEDGED" ? <Footprints aria-hidden className="size-[18px] shrink-0 text-go" /> : <Loader2 aria-hidden className="size-[18px] shrink-0 animate-spin text-marigold" />}
                      {r.status === "ACKNOWLEDGED" ? `${t[`help_${r.type}`]}: ${t.waiterComing}` : t.requestSent(r.type)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setHelpError(null);
                  setSheet("help");
                }}
                className={cn(
                  "inline-flex shrink-0 items-center justify-center gap-2 text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-marigold/70",
                  wideBar ? "h-14 rounded-[15px] bg-white/10 px-4" : "h-[52px] rounded-full pr-6 pl-5",
                  wideBar && cartCount === 0 && orders.length === 0 && "flex-1"
                )}
              >
                <BellRing aria-hidden className="size-5 text-marigold" /> {t.help}
              </button>

              {cartCount > 0 ? (
                <button type="button" onClick={openCart} className="flex h-14 min-w-0 flex-1 items-center justify-between gap-2 rounded-[15px] bg-marigold px-4 text-left text-navy outline-none focus-visible:ring-4 focus-visible:ring-marigold/45">
                  <span className="min-w-0">
                    <span className="block truncate text-sm leading-tight font-medium">{t.items(cartCount)}</span>
                    <span className="num block truncate text-lg leading-tight font-semibold">{price(cartTotal)}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-base font-semibold">
                    {t.viewOrder} <ArrowRight aria-hidden className="size-5" />
                  </span>
                </button>
              ) : (
                orders.length > 0 && (
                  <button type="button" onClick={() => setSheet("orders")} className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-[15px] bg-white/10 px-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-marigold/70">
                    {allServed ? <CircleCheck aria-hidden className="size-5 shrink-0 text-go" /> : <CookingPot aria-hidden className="size-5 shrink-0 text-marigold" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base leading-tight font-semibold">{t.status[allServed ? "SERVED" : (cooking?.status ?? "PREPARING")]}</span>
                      <span className="num block truncate text-[15px] leading-tight text-[#d3d5e2]">{t.billSoFar(price(billTotal))}</span>
                    </span>
                    <ChevronRight aria-hidden className="size-5 shrink-0" />
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      <CartSheet
        open={sheet === "cart"}
        onOpenChange={(open) => setSheet(open ? "cart" : null)}
        items={cartItems}
        taxRate={restaurant.taxRate}
        price={price}
        onQuantity={(item, n) => {
          setQuantity(item, n);
          if (n === 0 && cartItems.length === 1) setSheet(null);
        }}
        onNote={setNote}
        onPlace={() => void placeOrder()}
        placing={placing}
        error={placeError}
        ordered={orders.length > 0 ? { count: orderedCount, total: billTotal } : null}
        onSeeOrders={() => setSheet("orders")}
      />
      <HelpSheet open={sheet === "help"} onOpenChange={(open) => setSheet(open ? "help" : null)} requests={requests} busy={helpBusy} error={helpError} onAsk={(type) => void askFor(type)} />
      <OrdersSheet open={sheet === "orders"} onOpenChange={(open) => setSheet(open ? "orders" : null)} orders={orders} bill={status.data?.bill ?? null} phone={phone} price={price} />
      <VerifyPhone
        open={sheet === "verify"}
        onOpenChange={onVerifyOpenChange}
        slug={slug}
        token={token}
        restaurantName={restaurant.name}
        required={restaurant.customerOtp === "REQUIRED"}
        onVerified={onVerified}
      />
    </div>
  );
}
