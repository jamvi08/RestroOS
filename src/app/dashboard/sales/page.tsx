import { ArrowDownRight, ArrowUpRight, TrendingUp } from "lucide-react";
import { requireManagerPage } from "@/lib/dashboard-session";
import { billTotals, billsByHour, dishPairs, dishTotals, orderTotals, quietDishes, salesByHour, usualForWeekday, type DishTotal } from "@/lib/insights";
import { formatDay, formatHour, formatSpan, formatWeekday, formatWeekdayLong, istDateKey, istDayStart, istHour } from "@/lib/dates";
import { periodFor, RANGE_KEYS } from "@/lib/ranges";
import { EmptyState, PageHeader, Panel, StatCard, TH } from "@/components/dashboard/PageHeader";
import { RangeTabs, pickRange } from "@/components/dashboard/RangeTabs";
import { RefreshOnActivity } from "@/components/dashboard/PulseProvider";
import { SalesHero, type HeroPoint, type Metric } from "@/components/dashboard/SalesHero";
import { BarList, HeatGrid } from "@/components/dashboard/charts";
import { DishPhoto, SplitBar } from "@/components/dashboard/bits";
import { pctChange } from "@/components/spice/SpiceTile";
import { cn, commas, formatPrice } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;
// Sold at least this many to count as "selling faster than before"
const RISING_MIN = { today: 3, yesterday: 3, "7d": 5, "30d": 10, month: 10, lastMonth: 10 };

/** "12% up" against the period before, for the plain cards. */
function Change({ now, before, versus }: { now: number; before: number; versus: string }) {
  const pct = pctChange(now, before);
  if (pct === null) return null;
  const Icon = pct > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="flex flex-wrap items-center gap-x-1.5">
      <span className={cn("inline-flex items-center font-semibold", pct > 0 ? "text-success" : pct < 0 ? "text-destructive-strong" : "text-foreground")}>
        {pct !== 0 && <Icon className="size-4" />}
        {Math.abs(pct)}%
      </span>
      <span>{versus}</span>
    </span>
  );
}

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [{ restaurantId, currency, lang, t }, params] = await Promise.all([requireManagerPage(), searchParams]);
  const sl = t.dash.sales;
  const range = pickRange(params.range, RANGE_KEYS);
  const p = periodFor(range);
  const oneDay = p.days === 1;
  const versus = t.dash.versus[range](formatWeekdayLong(p.prevFrom, lang));
  const price = (n: number) => formatPrice(Math.round(n), currency);
  // Four whole weeks, so every weekday counts the same number of times
  const weeks = { from: istDayStart(28), to: istDayStart(0) };

  const [orders, bills, dishes, hours, billHours, beforeHours, beforeBillHours, usual, heat, pairs, quiet] = await Promise.all([
    orderTotals(restaurantId, p),
    billTotals(restaurantId, p),
    dishTotals(restaurantId, p),
    salesByHour(restaurantId, p.from, p.to),
    billsByHour(restaurantId, p.from, p.to),
    range === "7d" ? salesByHour(restaurantId, istDayStart(13), istDayStart(6)) : [],
    range === "7d" ? billsByHour(restaurantId, istDayStart(13), istDayStart(6)) : [],
    oneDay ? usualForWeekday(restaurantId, range === "yesterday" ? 1 : 0) : null,
    salesByHour(restaurantId, weeks.from, weeks.to),
    dishPairs(restaurantId, periodFor("30d")),
    quietDishes(restaurantId, istDayStart(29)),
  ]);

  const avg = (b: { collected: number; bills: number }) => (b.bills > 0 ? b.collected / b.bills : 0);
  const sum = <T,>(rows: T[], pick: (r: T) => number) => rows.reduce((s, r) => s + pick(r), 0);
  const measure = (s: { sales: number; orders: number }[], b: { total: number; bills: number }[]): Record<Metric, number> => {
    const count = sum(b, (x) => x.bills);
    return { sales: sum(s, (x) => x.sales), orders: sum(s, (x) => x.orders), avgBill: count > 0 ? sum(b, (x) => x.total) / count : 0 };
  };

  // One day by the hour (with a normal day behind it), anything longer by the day
  let points: HeroPoint[] = [];
  if (oneDay) {
    // A stray sale after midnight shouldn't stretch the chart by eight empty hours
    const usualDay = usual ? usual.byHour.reduce((a, b) => a + b, 0) : 0;
    const usualHours = usual ? usual.byHour.flatMap((v, h) => (v > usualDay * 0.01 ? [h] : [])) : [];
    const known = [...hours.map((x) => x.hour), ...usualHours];
    const nowHour = range === "today" ? istHour(p.to) : 23;
    if (known.length > 0) {
      const first = Math.min(...known);
      const last = Math.max(...known);
      points = Array.from({ length: last - first + 1 }, (_, i) => first + i).map((h) => ({
        key: String(h),
        axis: formatHour(h, lang),
        label: formatHour(h, lang),
        future: h > nowHour,
        now: measure(hours.filter((x) => x.hour === h), billHours.filter((x) => x.hour === h)),
        usual: usual ? { sales: usual.byHour[h], orders: 0, avgBill: 0 } : null,
      }));
    }
  } else {
    points = Array.from({ length: p.days }, (_, i) => {
      const midday = (shift: number) => new Date(p.from.getTime() + (i - shift) * DAY_MS + DAY_MS / 2);
      const key = istDateKey(midday(0));
      const lastWeek = istDateKey(midday(7));
      return {
        key,
        axis: p.days <= 7 ? formatWeekday(midday(0), lang) : String(Number(key.slice(8))),
        label: formatDay(midday(0), lang),
        future: false,
        now: measure(hours.filter((x) => x.day === key), billHours.filter((x) => x.day === key)),
        usual: range === "7d" ? measure(beforeHours.filter((x) => x.day === lastWeek), beforeBillHours.filter((x) => x.day === lastWeek)) : null,
      };
    });
  }

  // Weekday × hour, Monday first. A row runs from 5 am to 4 am, so Friday night stays
  // on Friday's row after midnight, and hours with next to no sales at either end are left out.
  const ofHour = (h: number) => sum(heat.filter((x) => x.hour === h), (x) => x.sales);
  const clock = Array.from({ length: 24 }, (_, i) => (i + 5) % 24);
  const open = clock.map((h) => ofHour(h) > sum(heat, (x) => x.sales) * 0.005);
  const heatHours = open.includes(true) ? clock.slice(open.indexOf(true), open.lastIndexOf(true) + 1) : [];
  const weekday = (key: string, hour: number) => (new Date(`${key}T12:00:00Z`).getUTCDay() + (hour < 5 ? 5 : 6)) % 7;
  const heatRows = Array.from({ length: 7 }, (_, d) => {
    const sample = new Date(Date.UTC(2026, 0, 5 + d, 6)); // 5 Jan 2026 was a Monday
    return {
      key: String(d),
      short: formatWeekday(sample, lang),
      long: formatWeekdayLong(sample, lang),
      values: heatHours.map((h) => sum(heat.filter((x) => x.hour === h && weekday(x.day, x.hour) === d), (x) => x.sales) / 4),
    };
  });
  const busiest = heatRows.flatMap((r) => r.values.map((v, i) => ({ v, when: `${r.long}, ${formatHour(heatHours[i], lang)}` }))).sort((a, b) => b.v - a.v)[0];

  const partOf = (h: number) => (h < 5 || h >= 19 ? "dinner" : h < 11 ? "morning" : h < 16 ? "lunch" : "evening") as keyof typeof sl.parts;
  const parts = (["morning", "lunch", "evening", "dinner"] as const).map((k) => ({ k, value: sum(hours.filter((x) => partOf(x.hour) === k), (x) => x.sales) }));

  const sold = sum(dishes, (d) => d.qty);
  const top = dishes.slice(0, 10);
  const rising = dishes
    .filter((d) => d.qty >= RISING_MIN[range] && d.qty >= d.before * 1.25 && d.qty > d.before)
    .sort((a, b) => b.qty - b.before - (a.qty - a.before))
    .slice(0, 5);

  const byCategory = new Map<string, number>();
  for (const d of dishes) byCategory.set(d.category ?? t.common.other, (byCategory.get(d.category ?? t.common.other) ?? 0) + d.revenue);
  const dishSales = sum(dishes, (d) => d.revenue);
  const share = (v: number, all: number) => (all > 0 ? `${Math.round((v / all) * 100)}%` : undefined);
  const veg = sum(dishes.filter((d) => d.isVeg), (d) => d.revenue);
  const hasNonVeg = dishes.some((d) => !d.isVeg);

  const change = (d: DishTotal) => {
    if (d.before === 0) return <span className="text-muted-foreground">{sl.isNew}</span>;
    const pct = Math.round(((d.qty - d.before) / d.before) * 100);
    if (pct === 0) return <span className="text-muted-foreground">{sl.same}</span>;
    return (
      <span className={cn("inline-flex items-center font-semibold", pct > 0 ? "text-success" : "text-destructive-strong")}>
        {pct > 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
        {Math.abs(pct)}%
      </span>
    );
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <RefreshOnActivity />
      <PageHeader
        title={sl.title}
        description={formatSpan(p.from, p.to, lang)}
        actions={<RangeTabs label={t.dash.ranges.label} basePath="/dashboard/sales" current={range} options={RANGE_KEYS.map((r) => ({ value: r, label: t.dash.ranges[r] }))} />}
      />

      {orders.now.orders === 0 && points.length === 0 ? (
        <EmptyState icon={TrendingUp} title={sl.none} />
      ) : (
        <>
          <SalesHero
            points={points}
            labelEvery={points.length > 16 ? 4 : points.length > 8 ? 3 : 1}
            currency={currency}
            headlines={{
              sales: { value: orders.now.sales, delta: pctChange(orders.now.sales, orders.before.sales) },
              orders: { value: orders.now.orders, delta: pctChange(orders.now.orders, orders.before.orders) },
              avgBill: { value: bills.now.bills > 0 ? avg(bills.now) : null, delta: bills.now.bills > 0 ? pctChange(avg(bills.now), avg(bills.before)) : null },
            }}
            labels={{
              metrics: { sales: sl.sales, orders: sl.orders, avgBill: sl.avgBill },
              choose: sl.title,
              versus,
              usual: range === "7d" ? sl.weekBefore : sl.usual,
              seeTable: sl.seeTable,
              when: oneDay ? sl.hour : sl.day,
            }}
          />

          <section className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            <StatCard label={sl.orders} value={commas(orders.now.orders)} hint={<Change now={orders.now.orders} before={orders.before.orders} versus={versus} />} />
            <StatCard
              label={sl.avgBill}
              value={bills.now.bills > 0 ? price(avg(bills.now)) : "–"}
              hint={bills.now.bills > 0 ? <Change now={avg(bills.now)} before={avg(bills.before)} versus={versus} /> : sl.noBills}
            />
            <StatCard label={sl.dishesSold} value={commas(sold)} hint={orders.now.orders > 0 && bills.now.bills > 0 ? sl.perBill((sold / Math.max(1, bills.now.bills)).toFixed(1)) : undefined} />
            <StatCard label={sl.tax} value={price(bills.now.tax)} hint={bills.now.tax > 0 ? sl.taxSplit(price(bills.now.tax / 2)) : undefined} />
          </section>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:items-start">
            {heatHours.length > 0 && (
              <Panel title={sl.busy} sub={sl.busySub} action={busiest && <span className="rounded-full bg-warning-soft px-3 py-1 text-sm font-semibold text-warning">{sl.busiest(busiest.when)}</span>}>
                <HeatGrid rows={heatRows} hours={heatHours.map((h) => ({ hour: h, label: formatHour(h, lang) }))} quietLabel={sl.quietLabel} busyLabel={sl.busyLabel} currency={currency} />
              </Panel>
            )}
            <Panel title={sl.dayParts} sub={t.dash.ranges[range]}>
              <BarList rows={parts.map((x) => ({ key: x.k, name: sl.parts[x.k], value: x.value, display: price(x.value), sub: share(x.value, orders.now.sales) }))} />
            </Panel>
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:items-start">
            <Panel title={sl.top} sub={t.dash.ranges[range]}>
              <table className="w-full text-[15px]">
                <thead>
                  <tr className="border-b border-border">
                    <TH className="hidden sm:table-cell">#</TH>
                    <TH className="w-full pl-0 sm:pl-3">{sl.colDish}</TH>
                    <TH className="text-right sm:text-left">{sl.colSold}</TH>
                    <TH className="pr-0 text-right sm:pr-3">{sl.colSales}</TH>
                    <TH className="hidden text-right sm:table-cell">{sl.colChange}</TH>
                  </tr>
                </thead>
                <tbody>
                  {top.map((d, i) => (
                    <tr key={d.key} className="border-b border-border last:border-b-0">
                      <td className="num hidden py-2.5 text-muted-foreground sm:table-cell">{i + 1}</td>
                      <td className="py-2.5 pr-2 sm:px-3">
                        <span className="flex items-center gap-3">
                          <DishPhoto src={d.imageUrl} className="size-9 rounded-[10px]" />
                          <span className="min-w-0">
                            <span className="block leading-snug font-medium text-foreground">{d.name}</span>
                            <span className="text-sm sm:hidden">{change(d)}</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-2 py-2.5 sm:px-3">
                        <span className="flex items-center justify-end gap-2.5 sm:w-36 sm:justify-start">
                          <span aria-hidden className="hidden h-2 rounded-full bg-[#3a4bb0] sm:block" style={{ width: `${Math.max(6, (d.qty / top[0].qty) * 68)}%` }} />
                          <span className="num text-foreground">{commas(d.qty)}</span>
                        </span>
                      </td>
                      <td className="num py-2.5 pl-2 text-right text-foreground sm:px-3">{price(d.revenue)}</td>
                      <td className="hidden py-2.5 pl-3 text-right text-sm sm:table-cell">{change(d)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>

            <div className="min-w-0 space-y-5">
              <Panel title={sl.byCategory} sub={t.dash.ranges[range]}>
                <BarList rows={[...byCategory.entries()].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ key: name, name, value, display: price(value), sub: share(value, dishSales) }))} />
              </Panel>
              {hasNonVeg && (
                <Panel title={sl.vegSplit} sub={t.dash.ranges[range]}>
                  <SplitBar
                    parts={[
                      { key: "veg", label: t.common.veg, value: veg, display: price(veg), color: "#148a5f" },
                      { key: "nonveg", label: sl.nonVeg, value: dishSales - veg, display: price(dishSales - veg), color: "#e07f22" },
                    ]}
                  />
                </Panel>
              )}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 xl:items-start">
            <Panel title={sl.stockUp} sub={sl.stockUpSub}>
              {rising.length === 0 ? (
                <p className="text-[15px] text-muted-foreground">{sl.stockUpNone}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {rising.map((d) => (
                    <li key={d.key} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="min-w-0 truncate text-[15px] font-medium text-foreground">{d.name}</span>
                      <span className="shrink-0 text-sm text-muted-foreground">{d.before > 0 ? sl.soldWas(d.qty, d.before) : sl.soldNew(d.qty)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title={sl.together} sub={sl.togetherSub}>
              {pairs.length === 0 ? (
                <p className="text-[15px] text-muted-foreground">{sl.togetherNone}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {pairs.map((x) => (
                    <li key={`${x.a}|${x.b}`} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="min-w-0 text-[15px] leading-snug font-medium text-foreground">
                        {x.a} <span className="text-muted-foreground">+</span> {x.b}
                      </span>
                      <span className="shrink-0 text-sm text-muted-foreground">{sl.billsN(x.together)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel id="not-ordered" title={sl.notOrdered} sub={quiet.length > 0 ? sl.notOrderedSub : undefined} className="scroll-mt-24 target:ring-2 target:ring-primary md:col-span-2 xl:col-span-1">
              {quiet.length === 0 ? (
                <p className="text-[15px] text-muted-foreground">{sl.allSold}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {quiet.slice(0, 8).map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                      <DishPhoto src={m.imageUrl} className="size-9 rounded-[10px]" />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-foreground">{m.name}</span>
                      <span className="num shrink-0 text-sm text-muted-foreground">{formatPrice(m.price, currency)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
