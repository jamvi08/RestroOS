import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { istDateKey, istDayStart } from "@/lib/dates";
import { QUIET_DAYS, SLOW_SHARE, type Health, type PlatformRestaurant } from "@/lib/platform-health";
import { periodFor } from "@/lib/ranges";

/**
 * How every restaurant on the platform is doing, for the super admin.
 * Sales mean the same as on the owner's pages: orders that weren't cancelled, tax included.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const ts = (d: Date) => Prisma.sql`${d.toISOString()}::timestamp`;

export async function getPlatform(now = new Date()) {
  const p = periodFor("30d", now);
  const back = (days: number) => new Date(now.getTime() - days * DAY_MS);
  const at = Prisma.sql`o."createdAt"`;

  type Totals = { id: string; orders: number; sales: number; ordersBefore: number; salesBefore: number; week: number; monthBefore: number };
  const [restaurants, totals, days, last] = await Promise.all([
    prisma.restaurants.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        address: true,
        phone: true,
        status: true,
        createdAt: true,
        users: { where: { role: "ADMIN" }, select: { name: true, email: true }, orderBy: { createdAt: "asc" }, take: 1 },
        _count: { select: { menu_items: { where: { isActive: true } }, tables: { where: { isActive: true } }, users: { where: { isActive: true, role: "WAITER" } } } },
      },
    }),
    prisma.$queryRaw<Totals[]>`
      select o."restaurantId" as id,
        (count(*) filter (where ${at} >= ${ts(p.from)}))::int as orders,
        coalesce(sum(o."totalAmount") filter (where ${at} >= ${ts(p.from)}), 0) as sales,
        (count(*) filter (where ${at} >= ${ts(p.prevFrom)} and ${at} < ${ts(p.prevTo)}))::int as "ordersBefore",
        coalesce(sum(o."totalAmount") filter (where ${at} >= ${ts(p.prevFrom)} and ${at} < ${ts(p.prevTo)}), 0) as "salesBefore",
        (count(*) filter (where ${at} >= ${ts(back(7))}))::int as week,
        (count(*) filter (where ${at} >= ${ts(back(35))} and ${at} < ${ts(back(7))}))::int as "monthBefore"
      from orders o
      where o.status <> 'CANCELLED' and ${at} >= ${ts(p.prevFrom)}
      group by 1`,
    prisma.$queryRaw<{ id: string; day: string; orders: number }[]>`
      select o."restaurantId" as id, to_char(${at} + interval '330 minutes', 'YYYY-MM-DD') as day, count(*)::int as orders
      from orders o
      where o.status <> 'CANCELLED' and ${at} >= ${ts(p.from)}
      group by 1, 2`,
    prisma.$queryRaw<{ id: string; last: Date | null }[]>`
      select r.id, (select max(o."createdAt") from orders o where o."restaurantId" = r.id) as last from restaurants r`,
  ]);

  const dayKeys = Array.from({ length: 30 }, (_, i) => istDateKey(istDayStart(29 - i)));
  const perDay = new Map(days.map((d) => [`${d.id} ${d.day}`, d.orders]));

  const list: PlatformRestaurant[] = restaurants.map((r) => {
    const sum = totals.find((x) => x.id === r.id);
    const lastOrder = last.find((x) => x.id === r.id)?.last ?? null;
    const week = sum?.week ?? 0;
    const usualWeek = Math.round((sum?.monthBefore ?? 0) / 4);
    // Calendar days in India: an order late last night was "yesterday", however few hours ago
    const quietDays = Math.round((Date.parse(istDateKey(now)) - Date.parse(istDateKey(lastOrder ?? r.createdAt))) / DAY_MS);
    const health: Health =
      r.status === "PENDING"
        ? "WAITING"
        : r.status === "REJECTED"
          ? "BLOCKED"
          : !lastOrder
            ? "SETUP"
            : quietDays >= QUIET_DAYS
              ? "QUIET"
              : usualWeek >= 10 && week < usualWeek * SLOW_SHARE
                ? "SLOWING"
                : "LIVE";
    return {
      id: r.id,
      name: r.name,
      address: r.address,
      phone: r.phone,
      createdAt: r.createdAt.toISOString(),
      ownerName: r.users[0]?.name ?? null,
      ownerEmail: r.users[0]?.email ?? null,
      health,
      lastOrderAt: lastOrder?.toISOString() ?? null,
      quietDays,
      orders: sum?.orders ?? 0,
      sales: sum?.sales ?? 0,
      salesBefore: sum?.salesBefore ?? 0,
      week,
      usualWeek,
      daily: dayKeys.slice(-14).map((day) => perDay.get(`${r.id} ${day}`) ?? 0),
      dishes: r._count.menu_items,
      tables: r._count.tables,
      waiters: r._count.users,
    };
  });

  const add = (key: "orders" | "sales" | "ordersBefore" | "salesBefore") => totals.reduce((s, x) => s + x[key], 0);
  return {
    list,
    orders: add("orders"),
    ordersBefore: add("ordersBefore"),
    sales: add("sales"),
    salesBefore: add("salesBefore"),
    /** Orders a day over the whole platform, 30 days */
    daily: dayKeys.map((day) => days.reduce((s, d) => s + (d.day === day ? d.orders : 0), 0)),
    joined: restaurants.filter((r) => r.createdAt >= p.from).length,
  };
}
