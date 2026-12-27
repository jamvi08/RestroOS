import Link from "next/link";
import { ArrowLeft, Ban, ChevronDown, Download, MessageCircle, MessageCircleOff, ReceiptIndianRupee, Share2 } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { billLines } from "@/lib/bills";
import { maskPhone } from "@/lib/customer";
import { formatDateTime, formatDay, formatSpan, formatTime, istDateKey } from "@/lib/dates";
import { periodFor, RANGE_KEYS } from "@/lib/ranges";
import { EmptyState, PageHeader } from "@/components/dashboard/PageHeader";
import { RangeTabs, pickRange } from "@/components/dashboard/RangeTabs";
import { RefreshOnActivity } from "@/components/dashboard/PulseProvider";
import { Pager, SlipLine } from "@/components/dashboard/bits";
import { DotText } from "@/components/spice/DotText";
import { SegmentedLinks } from "@/components/ui/segmented";
import { Chip } from "@/components/ui/chip";
import { buttonVariants } from "@/components/ui/button";
import type { Dict, Lang } from "@/i18n";
import { cn, commas, dotMoney, formatPrice } from "@/lib/utils";

const PAGE_SIZE = 50;
const SHOW = ["paid", "cancelled"] as const;
const PAY = ["all", "CASH", "UPI"] as const;

const LINES = { select: { name: true, price: true, quantity: true } } as const;
const BILL = {
  id: true,
  billNumber: true,
  tableNumber: true,
  subtotal: true,
  tax: true,
  totalAmount: true,
  paymentMethod: true,
  whatsappSentAt: true,
  createdAt: true,
  customers: { select: { phone: true } },
  users: { select: { name: true } },
  orders: { select: { taxRate: true, order_items: LINES } },
} as const;
type Bill = Awaited<ReturnType<typeof oneBill>> & {};

const oneBill = (restaurantId: string, billNumber: number) => prisma.bills.findFirst({ where: { restaurantId, billNumber }, select: BILL });

/** Dishes, tax and total, as on the guest's bill. */
function Lines({ orders, total, t, currency }: { orders: Bill["orders"]; total?: { subtotal: number; tax: number; totalAmount: number }; t: Dict; currency: string }) {
  const price = (n: number) => formatPrice(n, currency);
  return (
    <>
      <ul className="space-y-1.5">
        {billLines(orders).map((l) => (
          <li key={`${l.name}|${l.price}`} className="flex justify-between gap-3 text-[15px]">
            <span className="min-w-0 text-foreground">
              <span className="num text-muted-foreground">{l.quantity} ×</span> {l.name}
            </span>
            <span className="num shrink-0 text-[#55575e]">{price(l.price * l.quantity)}</span>
          </li>
        ))}
      </ul>
      {total && (
        <dl className="space-y-1 border-t border-dashed border-input pt-3 text-[15px]">
          <div className="flex justify-between text-muted-foreground">
            <dt>{t.common.itemsTotal}</dt>
            <dd className="num">{price(total.subtotal)}</dd>
          </div>
          {total.tax > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <dt>{t.common.tax(orders[0]?.taxRate ?? 0)}</dt>
              <dd className="num">{price(total.tax)}</dd>
            </div>
          )}
          <div className="flex justify-between font-semibold text-foreground">
            <dt>{t.common.total}</dt>
            <dd className="num">{price(total.totalAmount)}</dd>
          </div>
        </dl>
      )}
    </>
  );
}

function BillRow({ bill: b, t, lang, currency, open = false }: { bill: Bill; t: Dict; lang: Lang; currency: string; open?: boolean }) {
  const bt = t.dash.bills;
  const upi = b.paymentMethod === "UPI";
  const onWhatsApp = !b.customers ? null : b.whatsappSentAt ? (
    <MessageCircle role="img" aria-label={bt.sentOnWa} className="size-4 shrink-0 text-success sm:size-[18px]" />
  ) : (
    <MessageCircleOff role="img" aria-label={bt.waNotSent} className="size-4 shrink-0 text-destructive-strong sm:size-[18px]" />
  );
  return (
    <details open={open} className="group">
      <summary className="flex min-h-16 list-none items-center gap-3 px-4 py-3 outline-none hover:bg-muted/60 focus-visible:bg-muted md:gap-4 md:px-6 [&::-webkit-details-marker]:hidden">
        <span className="num w-[3.4rem] shrink-0 text-[15px] font-semibold text-foreground">#{b.billNumber}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-foreground">{t.common.table(b.tableNumber)}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {formatTime(b.createdAt, lang)}
            {/* A phone has room for the first name; the full one shows from tablets up */}
            {b.users && <span className="sm:hidden"> · {b.users.name.trim().split(/\s+/)[0]}</span>}
            {b.users && <span className="max-sm:hidden"> · {b.users.name}</span>}
          </span>
        </span>
        <span className="contents max-sm:hidden">{onWhatsApp}</span>
        <Chip tone={upi ? "indigo" : "amber"} className="max-sm:hidden">
          {upi ? t.common.upi : t.common.cash}
        </Chip>
        <span className="shrink-0 text-right">
          <span className="num block text-base font-semibold text-foreground sm:min-w-20">{formatPrice(b.totalAmount, currency)}</span>
          <span className="flex items-center justify-end gap-1.5 text-[13px] text-muted-foreground sm:hidden">
            {onWhatsApp}
            {upi ? t.common.upi : t.common.cash}
          </span>
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 bg-muted/55 px-4 py-4 md:pr-14 md:pl-[5.9rem]">
        <Lines orders={b.orders} total={b} t={t} currency={currency} />
        {b.customers && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {bt.customer(maskPhone(b.customers.phone))} · {b.whatsappSentAt ? bt.waSent : bt.waNotSent}
          </p>
        )}
      </div>
    </details>
  );
}

export default async function BillsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [{ restaurantId, restaurantName, currency, lang, t }, params] = await Promise.all([requireManagerPage(), searchParams]);
  const bt = t.dash.bills;

  // One bill, from search or from a review
  const wanted = Math.floor(Number(params.bill));
  if (params.bill !== undefined) {
    const bill = Number.isSafeInteger(wanted) && wanted > 0 && wanted < 2 ** 31 ? await oneBill(restaurantId, wanted) : null;
    return (
      <div className="max-w-3xl space-y-6">
        <Link href="/dashboard/bills" className="inline-flex min-h-10 items-center gap-1.5 rounded-md text-[15px] font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/35">
          <ArrowLeft className="size-4" /> {bt.allBills}
        </Link>
        {bill ? (
          <>
            <PageHeader title={t.panel.bill(bill.billNumber)} description={formatDateTime(bill.createdAt, lang)} />
            <section className="overflow-hidden rounded-[22px] border border-white/70 bg-card shadow-panel md:rounded-2xl">
              <BillRow bill={bill} t={t} lang={lang} currency={currency} open />
            </section>
          </>
        ) : (
          <EmptyState icon={ReceiptIndianRupee} title={bt.notFound} />
        )}
      </div>
    );
  }

  const range = pickRange(params.range, RANGE_KEYS);
  const show = pickRange(params.show, SHOW);
  const pay = pickRange(params.pay, PAY);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const p = periodFor(range);
  const oneDay = p.days === 1;
  const stillOpen = range !== "yesterday" && range !== "lastMonth";
  const price = (n: number) => formatPrice(Math.round(n), currency);
  const link = (to: { show?: string; pay?: string; page?: number }) => {
    const q = new URLSearchParams({ range });
    if ((to.show ?? show) === "cancelled") q.set("show", "cancelled");
    else if ((to.pay ?? pay) !== "all") q.set("pay", to.pay ?? pay);
    if (to.page && to.page > 1) q.set("page", String(to.page));
    return `/dashboard/bills?${q}`;
  };

  const inRange = { restaurantId, createdAt: { gte: p.from, lt: p.to } };
  const paidWhere = { ...inRange, ...(pay !== "all" && { paymentMethod: pay }) };
  const paging = { skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, orderBy: { createdAt: "desc" } as const };

  const [byMethod, cancelledSum, open, older, bills, cancelled] = await Promise.all([
    prisma.bills.groupBy({ by: ["paymentMethod"], where: inRange, _sum: { totalAmount: true, tax: true }, _count: true, _min: { billNumber: true }, _max: { billNumber: true } }),
    prisma.orders.aggregate({ where: { ...inRange, status: "CANCELLED" }, _sum: { totalAmount: true }, _count: true }),
    prisma.orders.aggregate({ where: { restaurantId, paymentStatus: "PENDING", status: { not: "CANCELLED" }, tableId: { not: null } }, _sum: { totalAmount: true } }),
    // Paid before bill numbers existed: counted in Sales, not listed here
    prisma.orders.count({ where: { ...inRange, paymentStatus: "PAID", billId: null } }),
    show === "paid" ? prisma.bills.findMany({ where: paidWhere, ...paging, select: BILL }) : [],
    show === "cancelled"
      ? prisma.orders.findMany({
          where: { ...inRange, status: "CANCELLED" },
          ...paging,
          select: { id: true, tableNumber: true, totalAmount: true, createdAt: true, diningSessionToken: true, customerNotes: true, taxRate: true, order_items: LINES },
        })
      : [],
  ]);

  const of = (rows: typeof byMethod) => ({
    total: rows.reduce((s, b) => s + (b._sum.totalAmount ?? 0), 0),
    tax: rows.reduce((s, b) => s + (b._sum.tax ?? 0), 0),
    count: rows.reduce((n, b) => n + b._count, 0),
  });
  const all = of(byMethod);
  const cash = of(byMethod.filter((b) => b.paymentMethod === "CASH"));
  const upi = of(byMethod.filter((b) => b.paymentMethod !== "CASH"));
  const first = Math.min(...byMethod.map((b) => b._min.billNumber ?? Infinity));
  const last = Math.max(...byMethod.map((b) => b._max.billNumber ?? 0));
  const unpaid = stillOpen ? (open._sum.totalAmount ?? 0) : 0;
  const listed = show === "cancelled" ? cancelledSum._count : pay === "CASH" ? cash.count : pay === "UPI" ? upi.count : all.count;
  const pages = Math.max(1, Math.ceil(listed / PAGE_SIZE));

  const span = formatSpan(p.from, p.to, lang);
  const heading = oneDay ? bt.dayClose : bt.summary;
  const cashLabel = oneDay ? t.dash.home.cashToCount : t.common.cash;
  // Opens WhatsApp with the numbers typed in; the owner picks who gets them
  const message = [
    `*${restaurantName}*`,
    `${heading}: ${span}`,
    "",
    `${cashLabel}: ${price(cash.total)} (${commas(cash.count)})`,
    `${t.common.upi}: ${price(upi.total)} (${commas(upi.count)})`,
    `*${bt.collected}: ${price(all.total)}*`,
    ...(all.tax > 0 ? [t.dash.sales.taxSplit(price(all.tax / 2))] : []),
    `${bt.title}: ${commas(all.count)}${all.count > 0 ? ` (${bt.numbers(first, last)})` : ""}`,
    `${bt.cancelledN(cancelledSum._count)}: ${price(cancelledSum._sum.totalAmount ?? 0)}`,
    ...(unpaid > 0 ? [`${bt.onTables}: ${price(unpaid)}`] : []),
  ].join("\n");

  const rows = show === "paid" ? bills : cancelled;
  const newDay = (i: number) => !oneDay && (i === 0 || istDateKey(rows[i - 1].createdAt) !== istDateKey(rows[i].createdAt));
  const dayHead = (d: Date) => <h3 className="border-b border-border bg-muted px-4 py-2 text-sm font-semibold text-[#55575e] md:px-6">{formatDay(d, lang)}</h3>;

  return (
    <div className="space-y-6 md:space-y-8">
      <RefreshOnActivity />
      <PageHeader
        title={bt.title}
        description={span}
        actions={<RangeTabs label={t.dash.ranges.label} basePath="/dashboard/bills" current={range} options={RANGE_KEYS.map((r) => ({ value: r, label: t.dash.ranges[r] }))} />}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] xl:items-start xl:gap-5">
        {/* The day on one printed slip */}
        <section aria-label={heading} className="drop-shadow-[0_18px_22px_rgb(20_23_43/0.16)] xl:sticky xl:top-6">
          <div className="torn rounded-t-[22px] bg-card px-5 pt-6 pb-9 md:px-7">
            <p className="eyebrow text-muted-foreground">{heading}</p>
            <p className="mt-4 text-[15px] text-[#55575e]">{bt.collected}</p>
            <p className="mt-2.5 text-foreground">
              <DotText value={dotMoney(all.total, currency)} label={price(all.total)} className="h-9" />
            </p>

            <dl className="mt-5 border-t border-dashed border-input pt-3">
              <SlipLine strong label={cashLabel} value={price(cash.total)} />
              <SlipLine strong label={t.common.upi} value={price(upi.total)} />
            </dl>
            <dl className="mt-3 border-t border-dashed border-input pt-3">
              <SlipLine label={bt.title} value={commas(all.count)} sub={all.count > 0 ? bt.numbers(first, last) : undefined} />
              <SlipLine label={bt.avgLabel} value={all.count > 0 ? price(all.total / all.count) : "–"} />
              {all.tax > 0 && (
                <>
                  <SlipLine label="CGST" value={price(all.tax / 2)} />
                  <SlipLine label="SGST" value={price(all.tax / 2)} />
                </>
              )}
            </dl>
            <dl className="mt-3 border-t border-dashed border-input pt-3">
              {stillOpen && <SlipLine label={bt.onTables} value={price(unpaid)} href="/dashboard/orders" />}
              <SlipLine label={bt.cancelledN(cancelledSum._count)} value={price(cancelledSum._sum.totalAmount ?? 0)} href={link({ show: "cancelled" })} />
            </dl>

            <div className="mt-6 grid gap-2.5">
              <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "success" })}>
                <Share2 /> {bt.share}
              </a>
              {all.count > 0 && (
                <a href={`/api/dashboard/bills/export?range=${range}`} className={buttonVariants({ variant: "outline" })}>
                  <Download /> {bt.file}
                </a>
              )}
            </div>
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedLinks
              label={bt.show}
              current={show}
              options={[
                { value: "paid", label: bt.paidTab(all.count), href: link({ show: "paid" }) },
                { value: "cancelled", label: bt.cancelledTab(cancelledSum._count), href: link({ show: "cancelled" }) },
              ]}
            />
            {show === "paid" && all.count > 0 && (
              <SegmentedLinks
                label={bt.paidHow}
                current={pay}
                options={[
                  { value: "all", label: bt.allWays, href: link({ pay: "all" }) },
                  { value: "CASH", label: t.common.cash, href: link({ pay: "CASH" }) },
                  { value: "UPI", label: t.common.upi, href: link({ pay: "UPI" }) },
                ]}
              />
            )}
          </div>

          {show === "paid" && older > 0 && <p className="rounded-xl bg-muted px-4 py-3 text-[15px] text-muted-foreground">{bt.older(older)}</p>}

          {rows.length === 0 ? (
            <EmptyState
              icon={show === "cancelled" ? Ban : ReceiptIndianRupee}
              title={show === "cancelled" ? bt.noneCancelled : bt.none}
              action={
                show === "paid" && range !== "30d" ? (
                  <Link href="/dashboard/bills?range=30d" className={buttonVariants({ variant: "outline" })}>
                    {bt.see30}
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-hidden rounded-[22px] border border-white/70 bg-card shadow-panel md:rounded-2xl">
              {show === "paid"
                ? bills.map((b, i) => (
                    <div key={b.id} className="border-b border-border last:border-b-0">
                      {newDay(i) && dayHead(b.createdAt)}
                      <BillRow bill={b} t={t} lang={lang} currency={currency} />
                    </div>
                  ))
                : cancelled.map((o, i) => (
                    <div key={o.id} className="border-b border-border last:border-b-0">
                      {newDay(i) && dayHead(o.createdAt)}
                      <details className="group">
                        <summary className="flex min-h-16 list-none items-center gap-3 px-4 py-3 outline-none hover:bg-muted/60 focus-visible:bg-muted md:gap-4 md:px-6 [&::-webkit-details-marker]:hidden">
                          <span className="min-w-0 flex-1">
                            <span className="block text-base font-semibold text-foreground">{t.common.table(o.tableNumber)}</span>
                            <span className="block truncate text-sm text-muted-foreground">
                              {formatTime(o.createdAt, lang)} · {o.diningSessionToken ? bt.fromQr : bt.fromWaiter}
                            </span>
                          </span>
                          <span className={cn("num shrink-0 text-base font-semibold", o.totalAmount > 0 ? "text-destructive-strong" : "text-muted-foreground")}>{formatPrice(o.totalAmount, currency)}</span>
                          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="space-y-3 bg-muted/55 px-4 py-4 md:px-6 md:pr-14">
                          {o.order_items.length === 0 ? <p className="text-[15px] text-muted-foreground">{bt.emptied}</p> : <Lines orders={[o]} t={t} currency={currency} />}
                          {o.customerNotes && (
                            <p className="text-sm text-[#55575e]">
                              {bt.note}: {o.customerNotes}
                            </p>
                          )}
                        </div>
                      </details>
                    </div>
                  ))}
            </div>
          )}

          <Pager page={page} pages={pages} href={(n) => link({ page: n })} t={t} />
        </section>
      </div>
    </div>
  );
}
