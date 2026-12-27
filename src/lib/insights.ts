import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { istDateKey, istDayStart } from "@/lib/dates";
import type { Period } from "@/lib/ranges";
import type { Usual } from "@/lib/usual";

/**
 * The owner's numbers, added up in the database.
 *
 * "Sales" = every order that wasn't cancelled, tax included, from the moment it
 * is placed. "Collected" = bills marked paid. Times are stored in UTC without a
 * zone, so dates go in as plain timestamps and IST is added by hand.
 */
const ts = (d: Date) => Prisma.sql`${d.toISOString()}::timestamp`;
const IST = Prisma.sql`interval '330 minutes'`;

type Both<T> = { now: T; before: T };
/** Rows for this period (cur = true) and the one it is compared with. */
const both = <T>(rows: ({ cur: boolean } & T)[], empty: T): Both<T> => ({
  now: rows.find((r) => r.cur) ?? empty,
  before: rows.find((r) => !r.cur) ?? empty,
});
const inPeriod = (col: Prisma.Sql, p: Period) =>
  Prisma.sql`((${col} >= ${ts(p.from)} and ${col} < ${ts(p.to)}) or (${col} >= ${ts(p.prevFrom)} and ${col} < ${ts(p.prevTo)}))`;

export async function orderTotals(restaurantId: string, p: Period) {
  type Row = { sales: number; orders: number; cancelled: number; cancelledAmount: number };
  const at = Prisma.sql`o."createdAt"`;
  const rows = await prisma.$queryRaw<({ cur: boolean } & Row)[]>`
    select ${at} >= ${ts(p.from)} as cur,
      coalesce(sum(o."totalAmount") filter (where o.status <> 'CANCELLED'), 0) as sales,
      (count(*) filter (where o.status <> 'CANCELLED'))::int as orders,
      (count(*) filter (where o.status = 'CANCELLED'))::int as cancelled,
      coalesce(sum(o."totalAmount") filter (where o.status = 'CANCELLED'), 0) as "cancelledAmount"
    from orders o
    where o."restaurantId" = ${restaurantId} and ${inPeriod(at, p)}
    group by 1`;
  return both<Row>(rows, { sales: 0, orders: 0, cancelled: 0, cancelledAmount: 0 });
}

export async function billTotals(restaurantId: string, p: Period) {
  type Row = { bills: number; collected: number; tax: number; cash: number; upi: number; cashBills: number; upiBills: number };
  const at = Prisma.sql`b."createdAt"`;
  const rows = await prisma.$queryRaw<({ cur: boolean } & Row)[]>`
    select ${at} >= ${ts(p.from)} as cur,
      count(*)::int as bills,
      sum(b."totalAmount") as collected,
      sum(b.tax) as tax,
      coalesce(sum(b."totalAmount") filter (where b."paymentMethod" = 'CASH'), 0) as cash,
      coalesce(sum(b."totalAmount") filter (where b."paymentMethod" <> 'CASH'), 0) as upi,
      (count(*) filter (where b."paymentMethod" = 'CASH'))::int as "cashBills",
      (count(*) filter (where b."paymentMethod" <> 'CASH'))::int as "upiBills"
    from bills b
    where b."restaurantId" = ${restaurantId} and ${inPeriod(at, p)}
    group by 1`;
  return both<Row>(rows, { bills: 0, collected: 0, tax: 0, cash: 0, upi: 0, cashBills: 0, upiBills: 0 });
}

/** Middle value of "first order to bill", in minutes. */
export async function tableTime(restaurantId: string, p: Period) {
  type Row = { mins: number | null };
  const at = Prisma.sql`b."createdAt"`;
  const rows = await prisma.$queryRaw<({ cur: boolean } & Row)[]>`
    select cur, percentile_cont(0.5) within group (order by mins) as mins from (
      select ${at} >= ${ts(p.from)} as cur, extract(epoch from ${at} - min(o."createdAt"))::float8 / 60 as mins
      from bills b join orders o on o."billId" = b.id
      where b."restaurantId" = ${restaurantId} and ${inPeriod(at, p)}
      group by b.id
    ) x group by 1`;
  return both<Row>(rows, { mins: null });
}

/** Of the guests who left a number, how many had eaten here before. */
export async function comeBacks(restaurantId: string, p: Period) {
  type Row = { guests: number; again: number };
  const at = Prisma.sql`b."createdAt"`;
  const rows = await prisma.$queryRaw<({ cur: boolean } & Row)[]>`
    select cur, count(*)::int as guests, (count(*) filter (where seen_before))::int as again from (
      select ${at} >= ${ts(p.from)} as cur, b."customerId",
        bool_or(exists (
          select 1 from bills e where e."customerId" = b."customerId" and e."createdAt" < ${at} - interval '3 hours'
        )) as seen_before
      from bills b
      where b."restaurantId" = ${restaurantId} and b."customerId" is not null and ${inPeriod(at, p)}
      group by 1, 2
    ) x group by 1`;
  return both<Row>(rows, { guests: 0, again: 0 });
}

export async function ratings(restaurantId: string, p: Period) {
  type Row = { good: number; okay: number; bad: number };
  const at = Prisma.sql`f."createdAt"`;
  const rows = await prisma.$queryRaw<({ cur: boolean } & Row)[]>`
    select ${at} >= ${ts(p.from)} as cur,
      (count(*) filter (where f.rating = 3))::int as good,
      (count(*) filter (where f.rating = 2))::int as okay,
      (count(*) filter (where f.rating = 1))::int as bad
    from feedback f
    where f."restaurantId" = ${restaurantId} and ${inPeriod(at, p)}
    group by 1`;
  return both<Row>(rows, { good: 0, okay: 0, bad: 0 });
}

export type Bucket = { day: string; hour: number; sales: number; orders: number };

/** Sales and orders for every IST hour of every IST day in a stretch of time. */
export async function salesByHour(restaurantId: string, from: Date, to: Date) {
  return prisma.$queryRaw<Bucket[]>`
    select to_char(o."createdAt" + ${IST}, 'YYYY-MM-DD') as day,
      extract(hour from o."createdAt" + ${IST})::int as hour,
      sum(o."totalAmount") as sales, count(*)::int as orders
    from orders o
    where o."restaurantId" = ${restaurantId} and o.status <> 'CANCELLED'
      and o."createdAt" >= ${ts(from)} and o."createdAt" < ${ts(to)}
    group by 1, 2 order by 1, 2`;
}

/** Bills for every IST hour of every IST day, for the "average bill" view. */
export async function billsByHour(restaurantId: string, from: Date, to: Date) {
  return prisma.$queryRaw<{ day: string; hour: number; total: number; bills: number }[]>`
    select to_char(b."createdAt" + ${IST}, 'YYYY-MM-DD') as day,
      extract(hour from b."createdAt" + ${IST})::int as hour,
      sum(b."totalAmount") as total, count(*)::int as bills
    from bills b
    where b."restaurantId" = ${restaurantId} and b."createdAt" >= ${ts(from)} and b."createdAt" < ${ts(to)}
    group by 1, 2 order by 1, 2`;
}

/** A normal day on this weekday, from the last 4 weeks. Null until there are 2 such days to go by. */
export async function usualForWeekday(restaurantId: string, daysAgo = 0): Promise<Usual | null> {
  const days = [7, 14, 21, 28].map((d) => istDayStart(d + daysAgo));
  const keys = new Set(days.map(istDateKey));
  const rows = (await salesByHour(restaurantId, days[3], istDayStart(6 + daysAgo))).filter((r) => keys.has(r.day));
  const open = new Set(rows.map((r) => r.day)).size;
  if (open < 2) return null;
  const byHour = Array.from({ length: 24 }, (_, h) => rows.filter((r) => r.hour === h).reduce((s, r) => s + r.sales, 0) / open);
  return { byHour, day: byHour.reduce((a, b) => a + b, 0) };
}

export type DishTotal = {
  key: string;
  menuItemId: string | null;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  category: string | null;
  qty: number;
  revenue: number;
  before: number;
};

/** Every dish sold in the period, most sold first, with how many sold in the period before. */
export async function dishTotals(restaurantId: string, p: Period, limit?: number) {
  const at = Prisma.sql`o."createdAt"`;
  return prisma.$queryRaw<DishTotal[]>`
    select coalesce(i."menuItemId", 'name:' || i.name) as key,
      max(i."menuItemId") as "menuItemId",
      coalesce(max(m.name), max(i.name)) as name,
      coalesce(max(m."imageUrl"), '') as "imageUrl",
      bool_and(i."isVeg") as "isVeg",
      max(c.name) as category,
      (coalesce(sum(i.quantity) filter (where ${at} >= ${ts(p.from)}), 0))::int as qty,
      coalesce(sum(i.quantity * i.price) filter (where ${at} >= ${ts(p.from)}), 0) as revenue,
      (coalesce(sum(i.quantity) filter (where ${at} < ${ts(p.from)}), 0))::int as before
    from order_items i
    join orders o on o.id = i."orderId"
    left join menu_items m on m.id = i."menuItemId"
    left join categories c on c.id = m."categoryId"
    where o."restaurantId" = ${restaurantId} and o.status <> 'CANCELLED' and ${inPeriod(at, p)}
    group by 1
    having sum(i.quantity) filter (where ${at} >= ${ts(p.from)}) > 0
    order by qty desc, revenue desc
    ${limit ? Prisma.sql`limit ${limit}` : Prisma.empty}`;
}

/** On the menu since before `since`, switched on, and nobody has ordered it. */
export async function quietDishes(restaurantId: string, since: Date) {
  return prisma.$queryRaw<{ id: string; name: string; price: number; imageUrl: string }[]>`
    select m.id, m.name, m.price, coalesce(m."imageUrl", '') as "imageUrl" from menu_items m
    where m."restaurantId" = ${restaurantId} and m."isActive" and m."isAvailable" and m."createdAt" < ${ts(since)}
      and not exists (
        select 1 from order_items i join orders o on o.id = i."orderId"
        where i."menuItemId" = m.id and o."restaurantId" = ${restaurantId} and o.status <> 'CANCELLED' and o."createdAt" >= ${ts(since)}
      )
    order by m.name`;
}

/** Dishes that end up on the same bill most often. */
export async function dishPairs(restaurantId: string, p: Period, limit = 5) {
  return prisma.$queryRaw<{ a: string; b: string; together: number; of: number }[]>`
    with lines as (
      select distinct o."billId" as bill, i."menuItemId" as dish
      from orders o join order_items i on i."orderId" = o.id
      where o."restaurantId" = ${restaurantId} and o.status <> 'CANCELLED' and o."billId" is not null and i."menuItemId" is not null
        and o."createdAt" >= ${ts(p.from)} and o."createdAt" < ${ts(p.to)}
    ), sold as (select dish, count(*)::int as n from lines group by 1),
    pairs as (
      select x.dish as da, y.dish as db, count(*)::int as together
      from lines x join lines y on x.bill = y.bill and x.dish < y.dish
      group by 1, 2 having count(*) >= 3
    )
    select ma.name as a, mb.name as b, together, least(sa.n, sb.n) as of
    from pairs join sold sa on sa.dish = da join sold sb on sb.dish = db
      join menu_items ma on ma.id = da join menu_items mb on mb.id = db
    order by together desc, ma.name limit ${limit}`;
}

/** Takings per person who marked bills paid. */
export async function staffTotals(restaurantId: string, p: Period) {
  return prisma.$queryRaw<{ staffId: string; bills: number; total: number; lastAt: Date }[]>`
    select b."staffId", count(*)::int as bills, sum(b."totalAmount") as total, max(b."createdAt") as "lastAt"
    from bills b
    where b."restaurantId" = ${restaurantId} and b."staffId" is not null
      and b."createdAt" >= ${ts(p.from)} and b."createdAt" < ${ts(p.to)}
    group by 1`;
}

/** Takings and usual sitting time per table. */
export async function perTable(restaurantId: string, p: Period) {
  return prisma.$queryRaw<{ tableId: string; bills: number; total: number; mins: number }[]>`
    select "tableId", count(*)::int as bills, sum(total) as total, percentile_cont(0.5) within group (order by mins) as mins from (
      select b."tableId", b."totalAmount" as total, extract(epoch from b."createdAt" - min(o."createdAt"))::float8 / 60 as mins
      from bills b join orders o on o."billId" = b.id
      where b."restaurantId" = ${restaurantId} and b."tableId" is not null
        and b."createdAt" >= ${ts(p.from)} and b."createdAt" < ${ts(p.to)}
      group by b.id
    ) x group by 1`;
}

/** Ratings joined to the bill they were about and the person who took the payment. */
export type Review = {
  id: string;
  rating: number;
  comment: string;
  tableNumber: string;
  createdAt: Date;
  billNumber: number | null;
  total: number | null;
  staff: string | null;
};
export async function reviews(restaurantId: string, p: Period, { rating, onlyComments = false, skip = 0, take = 50 }: { rating?: number; onlyComments?: boolean; skip?: number; take?: number } = {}) {
  return prisma.$queryRaw<Review[]>`
    select f.id, f.rating, coalesce(f.comment, '') as comment, f."tableNumber", f."createdAt",
      b."billNumber", b."totalAmount" as total, u.name as staff
    from feedback f
    left join lateral (
      select o."billId" from orders o where o."diningSessionToken" = f."sessionId" and o."billId" is not null order by o."createdAt" desc limit 1
    ) o on true
    left join bills b on b.id = o."billId"
    left join users u on u.id = b."staffId"
    where f."restaurantId" = ${restaurantId} and f."createdAt" >= ${ts(p.from)} and f."createdAt" < ${ts(p.to)}
      ${rating ? Prisma.sql`and f.rating = ${rating}` : Prisma.empty}
      ${onlyComments ? Prisma.sql`and coalesce(f.comment, '') <> ''` : Prisma.empty}
    order by f."createdAt" desc offset ${skip} limit ${take}`;
}

/** How fast "Call waiter", "Water" and "Bill" were answered: middle value in minutes, and how many took over 5. */
export async function requestSpeed(restaurantId: string, p: Period) {
  type Row = { calls: number; mins: number | null; slow: number };
  const at = Prisma.sql`r."createdAt"`;
  const rows = await prisma.$queryRaw<({ cur: boolean } & Row)[]>`
    select cur, count(*)::int as calls, percentile_cont(0.5) within group (order by mins) as mins, (count(*) filter (where mins > 5))::int as slow from (
      select ${at} >= ${ts(p.from)} as cur, extract(epoch from coalesce(r."acknowledgedAt", r."resolvedAt") - ${at})::float8 / 60 as mins
      from service_requests r
      where r."restaurantId" = ${restaurantId} and coalesce(r."acknowledgedAt", r."resolvedAt") is not null and ${inPeriod(at, p)}
    ) x group by 1`;
  return both<Row>(rows, { calls: 0, mins: null, slow: 0 });
}

export type CustomerGroup = "all" | "regular" | "fresh" | "slipping";
export type CustomerSort = "last" | "visits" | "spent";

/** Guests who left a number, with their visits (days with a paid bill), spend and last visit. */
const customersWith = (restaurantId: string) => Prisma.sql`
  select c.id, c.phone, c."offersOptIn" as offers, c."createdAt" as since,
    greatest(c."lastSeenAt", max(b."createdAt")) as last,
    count(distinct (b."createdAt" + ${IST})::date)::int as visits,
    coalesce(sum(b."totalAmount"), 0) as spent
  from customers c left join bills b on b."customerId" = c.id
  where c."restaurantId" = ${restaurantId}
  group by c.id`;

const inGroup = (group: CustomerGroup) => {
  const month = ts(istDayStart(30));
  if (group === "regular") return Prisma.sql`(visits >= 3 and last >= ${month})`;
  if (group === "slipping") return Prisma.sql`(visits >= 3 and last < ${month})`;
  if (group === "fresh") return Prisma.sql`(since >= ${month})`;
  return Prisma.sql`true`;
};

export async function customerGroups(restaurantId: string) {
  const [row] = await prisma.$queryRaw<(Record<CustomerGroup, number> & { offers: number })[]>`
    select count(*)::int as all, (count(*) filter (where offers))::int as offers,
      (count(*) filter (where ${inGroup("regular")}))::int as regular,
      (count(*) filter (where ${inGroup("fresh")}))::int as fresh,
      (count(*) filter (where ${inGroup("slipping")}))::int as slipping
    from (${customersWith(restaurantId)}) x`;
  return row;
}

export async function customerList(restaurantId: string, { group, sort, digits, skip, take }: { group: CustomerGroup; sort: CustomerSort; digits: string; skip: number; take: number }) {
  const order = { last: Prisma.sql`last desc`, visits: Prisma.sql`visits desc, spent desc`, spent: Prisma.sql`spent desc` }[sort];
  const rows = await prisma.$queryRaw<{ id: string; phone: string; offers: boolean; last: Date; visits: number; spent: number; found: number }[]>`
    select x.*, (count(*) over ())::int as found from (${customersWith(restaurantId)}) x
    where ${inGroup(group)} ${digits ? Prisma.sql`and phone like ${`%${digits}%`}` : Prisma.empty}
    order by ${order}, id offset ${skip} limit ${take}`;
  if (rows.length === 0) return [];

  // The dish each of them has spent most on (by count it would always be the bread)
  const often = await prisma.$queryRaw<{ id: string; name: string }[]>`
    select distinct on (b."customerId") b."customerId" as id, i.name
    from bills b join orders o on o."billId" = b.id join order_items i on i."orderId" = o.id
    where b."customerId" in (${Prisma.join(rows.map((r) => r.id))}) and o.status <> 'CANCELLED'
    group by 1, 2 order by 1, sum(i.quantity * i.price) desc, 2`;
  return rows.map((r) => ({ ...r, often: often.find((x) => x.id === r.id)?.name ?? null }));
}
