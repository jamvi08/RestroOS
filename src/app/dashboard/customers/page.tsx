import Form from "next/form";
import Link from "next/link";
import { ArrowDown, BadgePercent, Contact, Download, Heart, Hourglass, MessageCircle, Search, Sprout, Users } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { customerGroups, customerList, type CustomerSort } from "@/lib/insights";
import { istDateKey } from "@/lib/dates";
import { EmptyState, PageHeader } from "@/components/dashboard/PageHeader";
import { pickRange } from "@/components/dashboard/RangeTabs";
import { Pager } from "@/components/dashboard/bits";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { fieldStyles } from "@/components/ui/input";
import { cn, commas, formatPrice } from "@/lib/utils";

const PAGE_SIZE = 50;
const GROUPS = ["all", "regular", "fresh", "slipping"] as const;
const SORTS = ["last", "visits", "spent"] as const;
const LOOK = {
  all: { icon: Users, cls: "bg-navy text-marigold" },
  regular: { icon: Heart, cls: "bg-[#652856] text-white" },
  fresh: { icon: Sprout, cls: "bg-[#245a43] text-white" },
  slipping: { icon: Hourglass, cls: "bg-[#a92b1d] text-white" },
} as const;

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [{ restaurantId, currency, t }, params] = await Promise.all([requireManagerPage(), searchParams]);
  const ct = t.dash.customers;
  const group = pickRange(params.group, GROUPS);
  const sort = pickRange(params.sort, SORTS);
  const digits = typeof params.q === "string" ? params.q.replace(/\D/g, "").slice(-10) : "";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const [counts, restaurant, rows] = await Promise.all([
    customerGroups(restaurantId),
    prisma.restaurants.findUnique({ where: { id: restaurantId }, select: { customerOtp: true } }),
    customerList(restaurantId, { group, sort, digits, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);

  const link = (to: { group?: string; sort?: string; page?: number }) => {
    const q = new URLSearchParams();
    if ((to.group ?? group) !== "all") q.set("group", to.group ?? group);
    if ((to.sort ?? sort) !== "last") q.set("sort", to.sort ?? sort);
    if (digits && to.group === undefined) q.set("q", digits);
    if (to.page && to.page > 1) q.set("page", String(to.page));
    return `/dashboard/customers${q.size > 0 ? `?${q}` : ""}`;
  };
  const today = istDateKey(new Date());
  const ago = (d: Date) => {
    const n = daysBetween(istDateKey(d), today);
    return n <= 0 ? ct.today : ct.daysAgo(n);
  };
  const price = (n: number) => formatPrice(Math.round(n), currency);

  const sortHead = (by: CustomerSort, name: string, className?: string) => (
    <th className={cn("px-2 py-1 xl:px-3", className)} aria-sort={sort === by ? "descending" : undefined}>
      <Link
        href={link({ sort: by })}
        scroll={false}
        title={ct.sortBy(name)}
        className={cn("eyebrow inline-flex min-h-9 items-center gap-1 rounded-md font-medium whitespace-nowrap outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/35", sort === by ? "text-foreground" : "text-muted-foreground")}
      >
        {name}
        <ArrowDown className={cn("size-3", sort !== by && "opacity-0")} />
      </Link>
    </th>
  );

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        title={ct.title}
        actions={
          counts.offers > 0 ? (
            <a href="/api/dashboard/customers/export" className={buttonVariants({ variant: "outline" })}>
              <Download /> {ct.export}
            </a>
          ) : undefined
        }
      />

      {restaurant?.customerOtp === "OFF" && (
        <div className="flex flex-col gap-4 rounded-[22px] bg-navy p-5 text-white shadow-float sm:flex-row sm:items-center md:rounded-2xl md:p-6">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-white/10 text-marigold">
            <MessageCircle className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-semibold">{ct.turnOnText}</p>
            <p className="mt-0.5 text-[15px] text-[#c9cad6]">{ct.turnOnMore}</p>
          </div>
          <Link href="/dashboard/settings#whatsapp" className={buttonVariants({ variant: "marigold" })}>
            {ct.turnOn}
          </Link>
        </div>
      )}

      {counts.all === 0 ? (
        <EmptyState icon={Contact} title={ct.none} />
      ) : (
        <>
          <nav aria-label={ct.groups} className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {GROUPS.map((g) => {
              const { icon: Icon, cls } = LOOK[g];
              const on = g === group;
              return (
                <Link
                  key={g}
                  href={link({ group: g })}
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "flex min-w-0 flex-col gap-3 rounded-[20px] border-2 bg-card p-4 shadow-panel transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35 md:p-5",
                    on ? "border-primary" : "border-transparent hover:border-input"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-[11px]", cls)}>
                      <Icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 text-[15px] leading-tight font-medium text-foreground">{ct[g]}</span>
                  </span>
                  <span className="text-2xl font-semibold tracking-[-0.03em] text-foreground md:text-[28px]">{commas(counts[g])}</span>
                  <span className="text-[13px] leading-snug text-muted-foreground">{g === "all" ? ct.allHint(counts.offers) : ct[`${g}Hint`]}</span>
                </Link>
              );
            })}
          </nav>

          <section className="rounded-[22px] border border-white/70 bg-card p-4 shadow-panel md:rounded-2xl md:p-6">
            <Form action="/dashboard/customers" scroll={false} className="relative mb-2 max-w-sm">
              {group !== "all" && <input type="hidden" name="group" value={group} />}
              {sort !== "last" && <input type="hidden" name="sort" value={sort} />}
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" />
              <input key={digits} type="search" name="q" inputMode="numeric" defaultValue={digits} aria-label={ct.find} placeholder={ct.find} className={cn(fieldStyles, "h-12 pr-4 pl-11")} />
            </Form>

            {rows.length === 0 ? (
              <p className="py-10 text-center text-[15px] text-muted-foreground">{digits ? t.panel.nothingFound(digits) : ct.noneHere}</p>
            ) : (
              <>
                {/* Phones: one block per guest */}
                <ul className="divide-y divide-border md:hidden">
                  {rows.map((c) => (
                    <li key={c.id} className="py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="num text-base font-semibold text-foreground">{c.phone}</span>
                        <span className="num text-base text-foreground">{price(c.spent)}</span>
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
                        <span>
                          {ct.colVisits}: {c.visits}
                        </span>
                        <span>{ago(c.last)}</span>
                      </div>
                      {(c.often || c.offers) && (
                        <div className="mt-1.5 flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate text-[#55575e]">{c.often}</span>
                          {c.offers && (
                            <Chip tone="green">
                              <BadgePercent className="size-3.5" /> {ct.colOffers}
                            </Chip>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <table className="hidden w-full text-left text-[15px] md:table">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="eyebrow py-1 pr-3 font-medium text-muted-foreground">{ct.colPhone}</th>
                      {sortHead("visits", ct.colVisits, "text-right")}
                      {sortHead("spent", ct.colSpent, "text-right")}
                      {sortHead("last", ct.colLast)}
                      <th className="eyebrow px-2 py-1 font-medium xl:px-3 text-muted-foreground">{ct.colOften}</th>
                      <th className="eyebrow py-1 pl-3 font-medium text-muted-foreground">{ct.colOffers}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c) => (
                      <tr key={c.id} className="border-b border-border last:border-b-0">
                        <td className="num py-3 pr-3 font-semibold whitespace-nowrap text-foreground">+91 {c.phone}</td>
                        <td className="num py-3 pr-6 pl-2 text-right text-foreground xl:pr-7 xl:pl-3">{c.visits}</td>
                        <td className="num py-3 pr-6 pl-2 text-right text-foreground xl:pr-7 xl:pl-3">{price(c.spent)}</td>
                        <td className="px-2 py-3 whitespace-nowrap text-[#55575e] xl:px-3">{ago(c.last)}</td>
                        <td className="px-2 py-3 text-[#55575e] xl:px-3">{c.often ?? "–"}</td>
                        <td className="py-3 pl-3">
                          {c.offers ? (
                            <Chip tone="green">
                              <BadgePercent className="size-3.5" /> {t.common.yes}
                            </Chip>
                          ) : (
                            <span className="text-sm text-muted-foreground">{t.common.no}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </section>
          <Pager page={page} pages={Math.max(1, Math.ceil((rows[0]?.found ?? 0) / PAGE_SIZE))} href={(n) => link({ page: n })} t={t} />
        </>
      )}
    </div>
  );
}
