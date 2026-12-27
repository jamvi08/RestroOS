"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, BellRing, Check, CircleCheck, ClipboardList, CookingPot } from "lucide-react";
import { DishCard } from "@/components/customer/DishCard";
import { DotText } from "@/components/spice/DotText";
import { SpiceTile } from "@/components/spice/SpiceTile";
import { SparkArt } from "@/components/spice/art";
import { Button } from "@/components/ui/button";
import { TABLE_TILE } from "@/components/waiter/labels";
import { useT } from "@/i18n/client";
import type { TableState } from "@/lib/board";
import { centerInRow } from "@/lib/scroll";
import { cn, dotMoney, formatPrice } from "@/lib/utils";
import { SAMPLE_MENU } from "./dishes";

type Line = { id: string; name: string; quantity: number };
type Order = { lines: Line[]; count: number; total: number; seen: boolean };

/** Sample numbers for the day so far; the visitor's orders are added on top. */
const DAY = { sales: 38460, orders: 46, sold: { tikka: 21, biryani: 26, naan: 34 } as Record<string, number>, curve: [2, 5, 11, 19, 24, 17, 9, 12, 21, 30] };
const FLOOR: [string, TableState][] = [["1", "EATING"], ["2", "BILL"], ["3", "FREE"], ["4", "FREE"], ["5", "EATING"], ["6", "EATING"]];

function Phone({ step, label, children, innerRef }: { step: number; label: string; children: React.ReactNode; innerRef: (el: HTMLElement | null) => void }) {
  return (
    <section ref={innerRef} aria-label={label} className="w-[min(86vw,350px)] shrink-0 snap-center lg:w-auto lg:min-w-0 lg:flex-1">
      <h3 className="mb-3.5 flex items-center justify-center gap-2.5 text-[17px] font-semibold text-foreground">
        <span aria-hidden className="num inline-flex size-7 items-center justify-center rounded-full bg-navy text-[15px] font-semibold text-marigold">{step}</span>
        {label}
      </h3>
      <div className="rounded-[40px] bg-navy p-2.5 shadow-float">
        <div className="relative flex h-[580px] flex-col overflow-hidden rounded-[31px] bg-background">{children}</div>
      </div>
    </section>
  );
}

/** The product in one minute: order on the guest's phone, see it on the waiter's and in the owner's numbers. Nothing is sent anywhere. */
export function Demo() {
  const t = useT();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orders, setOrders] = useState<Order[]>([]);
  const phones = useRef<(HTMLElement | null)[]>([]);
  const row = useRef<HTMLDivElement>(null);

  const last = orders.at(-1) ?? null;
  const count = Object.values(cart).reduce((s, n) => s + n, 0);
  const total = SAMPLE_MENU.reduce((s, d) => s + d.price * (cart[d.id] ?? 0), 0);
  const sales = DAY.sales + orders.reduce((s, o) => s + o.total, 0);
  const sold = SAMPLE_MENU.map((d) => ({ ...d, sold: DAY.sold[d.id] + orders.reduce((s, o) => s + (o.lines.find((l) => l.id === d.id)?.quantity ?? 0), 0) })).sort((a, b) => b.sold - a.sold);
  const mine: TableState = !last ? "FREE" : last.seen ? "EATING" : "NEW_ORDER";
  const bill = orders.reduce((s, o) => s + o.total, 0);

  /** On a phone the three screens sit in a sideways row: move along with the order */
  const show = (i: number) => centerInRow(row.current, phones.current[i]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const showSoon = (i: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => show(i), 900);
  };

  const place = () => {
    setOrders((now) => [...now, { lines: SAMPLE_MENU.filter((d) => cart[d.id]).map((d) => ({ id: d.id, name: d.name, quantity: cart[d.id] })), count, total, seen: false }]);
    setCart({});
    showSoon(1);
  };
  const seen = () => {
    setOrders((now) => now.map((o) => ({ ...o, seen: true })));
    showSoon(2);
  };

  return (
    <div>
      <div ref={row} className="hide-scrollbar relative -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-14 sm:-mx-6 sm:px-6 lg:mx-0 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-10">
        <Phone step={1} label={t.landing.guest} innerRef={(el) => void (phones.current[0] = el)}>
          <header className="flex items-center gap-3 rounded-b-[22px] bg-navy px-4 pt-4 pb-4 text-white">
            <span aria-hidden className="inline-flex size-11 items-center justify-center rounded-lg bg-marigold text-xl font-bold text-navy">C</span>
            <span className="min-w-0">
              <span className="block truncate text-[17px] leading-tight font-semibold">Chulha Dhaba</span>
              <span className="block text-[15px] font-medium text-marigold">{t.common.table("4")}</span>
            </span>
          </header>
          <div className="hide-scrollbar grid flex-1 auto-rows-max gap-2.5 overflow-y-auto px-3 pt-3 pb-24">
            {SAMPLE_MENU.map((d) => (
              <DishCard key={d.id} item={d} price={formatPrice(d.price)} quantity={cart[d.id] ?? 0} canOrder onChange={(n) => setCart((now) => ({ ...now, [d.id]: n }))} />
            ))}
          </div>
          <div className="absolute inset-x-2.5 bottom-2.5" role="status">
            {count > 0 ? (
              <button type="button" onClick={place} className="flex h-16 w-full items-center justify-between gap-3 rounded-[21px] bg-marigold px-5 text-left text-navy shadow-float outline-none focus-visible:ring-4 focus-visible:ring-ring/50">
                <span>
                  <span className="block text-sm leading-tight font-medium">{t.common.items(count)}</span>
                  <span className="num block text-lg leading-tight font-semibold">{formatPrice(total)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-base font-semibold">
                  {t.customer.placeOrder} <ArrowRight aria-hidden className="size-5" />
                </span>
              </button>
            ) : last ? (
              <p className="flex h-16 items-center gap-2.5 rounded-[21px] bg-navy px-5 text-[15px] font-medium text-white shadow-float">
                <CircleCheck aria-hidden className="size-5 shrink-0 text-go" /> {t.landing.sentIn}
              </p>
            ) : null}
          </div>
        </Phone>

        <Phone step={2} label={t.landing.waiter} innerRef={(el) => void (phones.current[1] = el)}>
          <header className="flex items-center justify-between gap-3 rounded-b-[22px] bg-navy px-4 py-4 text-white">
            <span className="min-w-0">
              <span className="block truncate text-[17px] leading-tight font-semibold">Chulha Dhaba</span>
              <span className="flex items-center gap-1.5 text-[15px] text-[#d3d5e2]">
                <span aria-hidden className="size-2 rounded-full bg-go" /> {t.waiter.onDuty}
              </span>
            </span>
            <span aria-hidden className="relative inline-flex size-11 items-center justify-center rounded-full bg-white/10">
              <BellRing className="size-5 text-marigold" />
              {last && !last.seen && <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-alert ring-2 ring-navy" />}
            </span>
          </header>
          <div className="flex flex-1 flex-col gap-4 px-3 pt-4 pb-3" role="status">
            {last ? (
              <div key={orders.length} className="rise rounded-[22px] border border-white/70 bg-card p-4 shadow-panel">
                <div className="flex items-start gap-3">
                  <span aria-hidden className={cn("inline-flex size-12 shrink-0 items-center justify-center rounded-lg", last.seen ? "bg-[#245a43] text-white" : "bg-marigold text-navy")}>
                    {last.seen ? <CookingPot className="size-6" /> : <ClipboardList className="size-6" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xl leading-tight font-semibold tracking-[-0.02em]">{t.common.table("4")}</span>
                    <span className={cn("block text-base", last.seen ? "font-medium text-success" : "text-[#55575e]")}>
                      {last.seen ? t.waiter.orderStatus.PREPARING : `${t.waiter.request.NEW_ORDER} · ${t.common.items(last.count)}`}
                    </span>
                  </span>
                </div>
                <ul className="mt-3.5 space-y-1 rounded-lg bg-marigold-soft/60 px-3.5 py-3">
                  {last.lines.map((l) => (
                    <li key={l.id} className="flex gap-2.5 text-base">
                      <span className="num w-7 shrink-0 text-right font-semibold">{l.quantity}×</span> {l.name}
                    </li>
                  ))}
                </ul>
                {!last.seen && (
                  <Button className="mt-4 w-full" onClick={seen}>
                    <Check /> {t.waiter.gotIt}
                  </Button>
                )}
              </div>
            ) : (
              <p className="flex h-[176px] items-center justify-center rounded-[22px] border-[1.5px] border-dashed border-input bg-card/60 px-6 text-center text-[17px] font-medium text-[#55575e]">{t.landing.waiting}</p>
            )}
            <div className="mt-auto">
              <p className="mb-2.5 text-base font-semibold">{t.waiter.allTables}</p>
              <ul className="grid grid-cols-3 gap-2">
                {FLOOR.map(([no, state]) => {
                  const s = no === "4" ? mine : state;
                  return (
                    <li key={no} className={cn("flex h-[74px] flex-col justify-between rounded-xl p-2.5 transition-colors duration-500", TABLE_TILE[s])}>
                      <span className="text-xl leading-none font-semibold">{no}</span>
                      <span className="text-[13px] leading-tight font-medium break-words">{t.waiter.state[s]}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </Phone>

        <Phone step={3} label={t.landing.you} innerRef={(el) => void (phones.current[2] = el)}>
          <div className="flex flex-1 flex-col gap-2.5 p-3">
            <SpiceTile
              key={sales}
              spice="neel"
              label={t.panel.todaySoFar}
              value={dotMoney(sales)}
              hint={
                <span className="num text-[15px]">
                  {t.nav.liveShort}: {DAY.orders + orders.length}
                </span>
              }
              art={<SparkArt values={[...DAY.curve, ...orders.map((o, i) => 30 + o.total / 90 + i * 2)]} className="h-[76px]" />}
              className="min-h-[214px] md:min-h-[214px] md:rounded-[22px]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[20px] border border-white/70 bg-card p-3.5 shadow-panel">
                <p className="text-[15px] leading-tight text-[#55575e]">{t.dash.home.tablesBusy}</p>
                <DotText key={mine} value={`${FLOOR.filter(([no, s]) => (no === "4" ? mine : s) !== "FREE").length}`} className="mt-2.5 h-7" />
              </div>
              <div className="rounded-[20px] border border-white/70 bg-card p-3.5 shadow-panel">
                <p className="text-[15px] leading-tight text-[#55575e]">{t.dash.home.onTables}</p>
                <DotText key={bill} value={dotMoney(3180 + bill)} className="mt-2.5 h-7" />
              </div>
            </div>
            <ul className="flex flex-1 flex-col justify-around rounded-[20px] border border-white/70 bg-card px-4 py-2 shadow-panel">
              {sold.map((d) => (
                <li key={d.id} className="py-1.5">
                  <span className="flex items-baseline justify-between gap-3 text-base">
                    <span className="truncate font-medium">{d.name}</span>
                    <span className="num font-semibold">{d.sold}</span>
                  </span>
                  <span aria-hidden className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[#ece5d9]">
                    <span className="block h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${(d.sold / Math.max(...sold.map((x) => x.sold))) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Phone>
      </div>
      <p className="eyebrow relative -mt-6 text-center text-[#55575e] lg:mt-0">{t.landing.sample}</p>
    </div>
  );
}
