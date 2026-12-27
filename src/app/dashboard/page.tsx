import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Check, NotebookPen } from "lucide-react";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { billTotals, comeBacks, dishTotals, orderTotals, quietDishes, ratings, reviews, salesByHour, tableTime } from "@/lib/insights";
import { formatDayLong, formatWeekdayLong, istDateKey, istHour } from "@/lib/dates";
import { periodFor } from "@/lib/ranges";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, SectionTitle } from "@/components/dashboard/PageHeader";
import { RangeTabs, pickRange } from "@/components/dashboard/RangeTabs";
import { RefreshOnActivity } from "@/components/dashboard/PulseProvider";
import { FloorNow, LiveStrip, NeedsYou, UsualByNow } from "@/components/dashboard/HomeLive";
import { DishCard, More, ReviewLine, SplitBar } from "@/components/dashboard/bits";
import type { Tip } from "@/components/dashboard/alerts";
import { SpiceTile, pctChange } from "@/components/spice/SpiceTile";
import { ChilliArt, MoodArt, ReceiptArt, RingArt, SparkArt, TableClockArt, ThaliArt } from "@/components/spice/art";
import { cn, commas, dotMoney, formatPrice } from "@/lib/utils";

const RANGES = ["today", "yesterday", "7d", "30d"] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [{ restaurantId, restaurantName, currency, lang, t }, session, params] = await Promise.all([requireManagerPage(), getServerSession(authOptions), searchParams]);
  if (!session?.user?.id) redirect("/login");
  const h = t.dash.home;
  const range = pickRange(params.range, RANGES);
  const p = periodFor(range);
  const price = (n: number) => formatPrice(Math.round(n), currency);
  const month = periodFor("30d");

  const [user, setup, orders, bills, time, back, happy, hours, top, comments, quiet, noPhoto, waiters] = await Promise.all([
    prisma.users.findUnique({ where: { id: session.user.id }, select: { name: true } }),
    prisma.restaurants.findUniqueOrThrow({
      where: { id: restaurantId },
      select: { customerOtp: true, _count: { select: { menu_items: { where: { isActive: true } }, tables: { where: { isActive: true } } } } },
    }),
    orderTotals(restaurantId, p),
    billTotals(restaurantId, p),
    tableTime(restaurantId, p),
    comeBacks(restaurantId, p),
    ratings(restaurantId, p),
    salesByHour(restaurantId, p.from, p.to),
    dishTotals(restaurantId, p, 4),
    reviews(restaurantId, month, { onlyComments: true, take: 3 }),
    quietDishes(restaurantId, month.from),
    prisma.menu_items.count({ where: { restaurantId, isActive: true, OR: [{ imageUrl: "" }, { imageUrl: null }] } }),
    prisma.users.count({ where: { restaurantId, role: "WAITER", isActive: true } }),
  ]);

  // Sales line for the first tile: by hour for one day, by day otherwise
  const spark =
    p.days === 1
      ? hours.length > 0
        ? Array.from({ length: (range === "today" ? istHour(p.to) : 23) - hours[0].hour + 1 }, (_, i) => hours.find((x) => x.hour === hours[0].hour + i)?.sales ?? 0)
        : []
      : Array.from({ length: p.days }, (_, i) => {
          const key = istDateKey(new Date(p.from.getTime() + i * DAY_MS + DAY_MS / 2));
          return hours.filter((x) => x.day === key).reduce((s, x) => s + x.sales, 0);
        });

  const versus = t.dash.versus[range](formatWeekdayLong(p.prevFrom, lang));
  const avg = (b: { collected: number; bills: number }) => (b.bills > 0 ? b.collected / b.bills : 0);
  const share = (part: number, all: number) => (all > 0 ? Math.round((part / all) * 100) : null);
  const cameBack = share(back.now.again, back.now.guests);
  const cameBackBefore = share(back.before.again, back.before.guests);
  const rated = happy.now.good + happy.now.okay + happy.now.bad;
  const ratedBefore = happy.before.good + happy.before.okay + happy.before.bad;
  const happyNow = share(happy.now.good, rated);
  const happyBefore = share(happy.before.good, ratedBefore);
  // Two shares are compared in points; a handful of guests says nothing, so no arrow for those
  const points = (now: number | null, before: number | null, n: number, nBefore: number) => (now !== null && before !== null && n >= 5 && nBefore >= 5 ? now - before : null);
  const mins = time.now.mins === null ? null : Math.round(time.now.mins);

  const dishes = setup._count.menu_items;
  const tables = setup._count.tables;
  const needsSetup = dishes === 0 || tables === 0;

  // Calm suggestions. "Not now" puts one away for two weeks (see NeedsYou).
  const putAway = ((await cookies()).get("tips_off")?.value ?? "").split(".");
  const all: Tip[] = [];
  if (!needsSetup) {
    if (waiters === 0) all.push({ kind: "noWaiter" });
    if (setup.customerOtp === "OFF") all.push({ kind: "askNumber" });
    if (quiet.length > 0) all.push({ kind: "notOrdered", count: quiet.length, names: quiet.slice(0, 3).map((m) => m.name) });
    if (noPhoto > 0) all.push({ kind: "noPhoto", count: noPhoto });
  }
  const tips = all.filter((x) => !putAway.includes(x.kind));

  const title = h.greeting(user?.name.split(" ")[0] ?? "");
  const today = formatDayLong(new Date(), lang);

  // A new restaurant has nothing to count yet: just show what to do first
  if (needsSetup) {
    return (
      <div className="space-y-7 md:space-y-8">
        <PageHeader over={today} title={title} description={restaurantName} />
        <Panel title={h.setupTitle} className="max-w-2xl">
          <ol className="space-y-3">
            {[
              { done: dishes > 0, text: h.setupMenu, href: "/dashboard/menu", cta: h.addMenu },
              { done: tables > 0, text: h.setupTables, href: "/dashboard/tables", cta: h.addTables },
              { done: waiters > 0, text: h.setupWaiters, href: "/dashboard/staff", cta: t.panel.addWaiter },
            ].map((step, i) => (
              <li key={step.href} className={cn("flex flex-wrap items-center gap-3 rounded-xl p-3.5", step.done ? "bg-success-soft" : "bg-muted")}>
                <span className={cn("num inline-flex size-9 shrink-0 items-center justify-center rounded-[11px] text-sm font-semibold", step.done ? "bg-success text-white" : "bg-navy text-marigold")}>
                  {step.done ? <Check className="size-4" /> : i + 1}
                </span>
                <span className={cn("min-w-40 flex-1 text-[15px] font-medium", step.done && "text-[#17663a]")}>{step.text}</span>
                {!step.done && (
                  <Link href={step.href} className={buttonVariants({ size: "sm" })}>
                    {step.cta}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-7 md:space-y-8">
      <RefreshOnActivity />
      <PageHeader
        over={today}
        title={title}
        description={`${restaurantName} · ${t.waiter.tabTables}: ${tables} · ${t.panel.dishes}: ${dishes}`}
        actions={
          <>
            <RangeTabs label={t.dash.ranges.label} basePath="/dashboard" current={range} options={RANGES.map((r) => ({ value: r, label: t.dash.ranges[r] }))} />
            <Link href="/waiter" className={buttonVariants()}>
              <NotebookPen /> {h.takeOrder}
            </Link>
          </>
        }
      />

      <LiveStrip />

      {/* Phone and tablet: what needs you, then the numbers, then the floor. Computer: numbers across the top. */}
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] xl:items-start xl:gap-x-5 xl:gap-y-8">
        <section className="min-w-0 space-y-4 max-xl:order-2 xl:col-span-2">
          <SectionTitle title={h.glance} note={versus} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            <SpiceTile
              spice="neel"
              label={t.dash.sales.sales}
              value={dotMoney(orders.now.sales, currency)}
              spoken={price(orders.now.sales)}
              delta={pctChange(orders.now.sales, orders.before.sales)}
              versus={versus}
              hint={range === "today" ? <UsualByNow fallback={t.dash.sales.ordersN(orders.now.orders)} /> : t.dash.sales.ordersN(orders.now.orders)}
              href={`/dashboard/sales?range=${range}`}
              art={<SparkArt values={spark} />}
              i={0}
              className="col-span-2"
            />
            <SpiceTile
              spice="haldi"
              label={t.dash.sales.avgBill}
              value={bills.now.bills > 0 ? dotMoney(avg(bills.now), currency) : "–"}
              spoken={price(avg(bills.now))}
              delta={bills.now.bills > 0 ? pctChange(avg(bills.now), avg(bills.before)) : null}
              versus={versus}
              hint={t.dash.bills.paidBills(bills.now.bills)}
              href={`/dashboard/bills?range=${range}`}
              art={<ThaliArt />}
              i={1}
            />
            <SpiceTile
              spice="mirchi"
              label={h.cancelled}
              value={commas(orders.now.cancelled)}
              unit={t.dash.sales.orders.toLowerCase()}
              hint={orders.now.cancelled > 0 ? h.cancelledHint(price(orders.now.cancelledAmount)) : h.noneCancelled}
              delta={orders.before.cancelled >= 3 ? pctChange(orders.now.cancelled, orders.before.cancelled) : null}
              goodWhen="down"
              versus={versus}
              href={`/dashboard/bills?show=cancelled&range=${range}`}
              art={<ChilliArt />}
              i={2}
            />
            <SpiceTile
              spice="patta"
              label={h.tableTime}
              value={mins === null ? "–" : String(mins)}
              unit={mins === null ? undefined : t.time.minUnit}
              hint={h.tableTimeHint}
              delta={mins !== null && time.before.mins ? pctChange(mins, Math.round(time.before.mins)) : null}
              goodWhen="down"
              versus={versus}
              href="/dashboard/tables"
              art={<TableClockArt />}
              i={3}
            />
            <SpiceTile
              spice="kokum"
              label={h.cameBack}
              value={cameBack === null ? "–" : `${cameBack}%`}
              hint={back.now.guests > 0 ? h.cameBackHint(back.now.guests) : h.noNumbers}
              delta={points(cameBack, cameBackBefore, back.now.guests, back.before.guests)}
              versus={versus}
              href="/dashboard/customers"
              art={<RingArt pct={cameBack ?? 0} />}
              i={4}
            />
            <SpiceTile
              spice="dalchini"
              label={h.happy}
              value={happyNow === null ? "–" : `${happyNow}%`}
              hint={rated > 0 ? h.happyHint(rated) : h.noRatings}
              delta={points(happyNow, happyBefore, rated, ratedBefore)}
              versus={versus}
              href={`/dashboard/reviews?range=${range}`}
              art={rated > 0 ? <MoodArt {...happy.now} /> : <ReceiptArt />}
              i={5}
              className="col-span-2"
            />
          </div>
        </section>

        <div className="min-w-0 max-xl:order-1 xl:col-start-2 xl:row-start-2">
          <NeedsYou tips={tips} />
        </div>

        <div className="min-w-0 space-y-5 max-xl:order-3 xl:col-start-1 xl:row-start-2">
          <FloorNow />

          <Panel
            title={h.fastest}
            sub={t.dash.ranges[range]}
            action={<More href="/dashboard/sales?range=30d">{h.seeAll}</More>}
          >
            {top.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">{t.dash.sales.none}</p>
            ) : (
              <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {top.map((d, i) => (
                  <DishCard key={d.key} rank={i + 1} dish={d} max={top[0].qty} soldLabel={h.sold(d.qty)} />
                ))}
              </ol>
            )}
          </Panel>

          <div className="grid gap-5 md:grid-cols-2 md:items-start">
            <Panel title={h.money} sub={t.dash.ranges[range]}>
              <SplitBar
                parts={[
                  { key: "cash", label: range === "today" ? h.cashToCount : t.common.cash, value: bills.now.cash, display: price(bills.now.cash), color: "#e07f22" },
                  { key: "upi", label: range === "today" ? h.upiIn : t.common.upi, value: bills.now.upi, display: price(bills.now.upi), color: "#3a4bb0" },
                ]}
              />
            </Panel>

            <Panel title={h.guests} action={<More href="/dashboard/reviews">{h.seeAll}</More>}>
              {comments.length === 0 ? (
                <p className="text-[15px] text-muted-foreground">{h.noComments}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {comments.map((r) => (
                    <ReviewLine key={r.id} review={r} t={t} lang={lang} />
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
