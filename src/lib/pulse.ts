import prisma from "@/lib/prisma";
import { getBoard, type BoardTable } from "@/lib/board";
import { istDayStart } from "@/lib/dates";

/**
 * What is happening in the restaurant this minute, and what needs the owner.
 * Fetched when the panel opens and then every few seconds by PulseProvider, so
 * the badges, the bell and the Home page all tell the same story.
 */
export type OwnerAlert =
  | { id: string; kind: "newOrder"; tone: "now"; tableId: string; table: string; mins: number }
  | { id: string; kind: "call"; tone: "now"; tableId: string; table: string; mins: number; type: "CALL_WAITER" | "WATER" | "BILL" }
  | { id: string; kind: "longTable"; tone: "soon"; tableId: string; table: string; mins: number; amount: number }
  | { id: string; kind: "badRating"; tone: "soon"; count: number; table: string; comments: string[] }
  | { id: string; kind: "cancelled"; tone: "soon"; count: number; amount: number; usual: number }
  | { id: string; kind: "waFailed"; tone: "soon"; count: number }
  | { id: string; kind: "soldOut"; tone: "soon"; count: number; names: string[] };

export type Pulse = {
  at: string;
  floor: BoardTable[];
  /** Unpaid food on tables right now */
  onTables: number;
  newOrders: { count: number; oldest: string | null };
  calls: { count: number; oldest: string | null };
  today: { sales: number; orders: number; collected: number; bills: number; cash: number; upi: number };
  soldOut: number;
  alerts: OwnerAlert[];
};

/** Minutes before something waiting becomes the owner's business. */
const LATE = { order: 5, call: 3, table: 150 };
const MIN = 60 * 1000;

export async function getPulse(restaurantId: string): Promise<Pulse> {
  const now = Date.now();
  const today = istDayStart();
  const todayWhere = { restaurantId, createdAt: { gte: today } };

  const [board, orders, bills, soldOut, unsent, unhappy, cancelledToday, cancelledBefore] = await Promise.all([
    getBoard(restaurantId),
    prisma.orders.aggregate({ where: { ...todayWhere, status: { not: "CANCELLED" } }, _sum: { totalAmount: true }, _count: true }),
    prisma.bills.groupBy({ by: ["paymentMethod"], where: todayWhere, _sum: { totalAmount: true }, _count: true }),
    prisma.menu_items.findMany({ where: { restaurantId, isActive: true, isAvailable: false }, orderBy: { name: "asc" }, select: { name: true } }),
    // Give WhatsApp two minutes before calling a bill unsent
    prisma.bills.count({
      where: { restaurantId, customerId: { not: null }, whatsappSentAt: null, createdAt: { gte: today, lt: new Date(now - 2 * MIN) } },
    }),
    prisma.feedback.findMany({
      where: { restaurantId, rating: 1, createdAt: { gte: new Date(now - 12 * 60 * MIN) } },
      orderBy: { createdAt: "desc" },
      select: { tableNumber: true, comment: true },
    }),
    prisma.orders.aggregate({ where: { ...todayWhere, status: "CANCELLED" }, _sum: { totalAmount: true }, _count: true }),
    prisma.orders.count({ where: { restaurantId, status: "CANCELLED", createdAt: { gte: istDayStart(28), lt: today } } }),
  ]);

  const minsSince = (iso: string) => Math.floor((now - new Date(iso).getTime()) / MIN);
  const unseen = board.alerts.filter((a) => a.kind === "ORDER");
  const calling = board.alerts.filter((a) => a.kind === "REQUEST" && a.status === "OPEN");
  const usualCancelled = Math.round(cancelledBefore / 28);

  const alerts: OwnerAlert[] = [
    ...unseen
      .filter((a) => minsSince(a.createdAt) >= LATE.order)
      .map((a) => ({ id: a.key, kind: "newOrder" as const, tone: "now" as const, tableId: a.tableId, table: a.tableNumber, mins: minsSince(a.createdAt) })),
    ...calling
      .filter((a) => minsSince(a.createdAt) >= LATE.call)
      .map((a) => ({
        id: a.key,
        kind: "call" as const,
        tone: "now" as const,
        tableId: a.tableId,
        table: a.tableNumber,
        mins: minsSince(a.createdAt),
        type: a.type as "CALL_WAITER" | "WATER" | "BILL",
      })),
    ...board.tables
      .filter((t) => t.since && t.runningTotal > 0 && minsSince(t.since) >= LATE.table)
      .map((t) => ({
        id: `long:${t.id}`,
        kind: "longTable" as const,
        tone: "soon" as const,
        tableId: t.id,
        table: t.tableNumber,
        mins: minsSince(t.since!),
        amount: t.runningTotal,
      })),
  ];
  if (unhappy.length > 0) {
    const comments = unhappy.flatMap((f) => f.comment || []).slice(0, 2);
    alerts.push({ id: "badRating", kind: "badRating", tone: "soon", count: unhappy.length, table: unhappy[0].tableNumber, comments });
  }
  if (cancelledToday._count >= 3 && cancelledToday._count >= usualCancelled * 2) {
    alerts.push({
      id: "cancelled",
      kind: "cancelled",
      tone: "soon",
      count: cancelledToday._count,
      amount: cancelledToday._sum.totalAmount ?? 0,
      usual: usualCancelled,
    });
  }
  if (unsent > 0) alerts.push({ id: "waFailed", kind: "waFailed", tone: "soon", count: unsent });
  if (soldOut.length > 0) {
    alerts.push({ id: "soldOut", kind: "soldOut", tone: "soon", count: soldOut.length, names: soldOut.slice(0, 3).map((d) => d.name) });
  }

  const method = (cash: boolean) => bills.filter((b) => (b.paymentMethod === "CASH") === cash).reduce((s, b) => s + (b._sum.totalAmount ?? 0), 0);

  return {
    at: new Date(now).toISOString(),
    floor: board.tables,
    onTables: board.tables.reduce((s, t) => s + t.runningTotal, 0),
    // Both lists come oldest first
    newOrders: { count: unseen.length, oldest: unseen[0]?.createdAt ?? null },
    calls: { count: calling.length, oldest: calling[0]?.createdAt ?? null },
    today: {
      sales: orders._sum.totalAmount ?? 0,
      orders: orders._count,
      collected: method(true) + method(false),
      bills: bills.reduce((n, b) => n + b._count, 0),
      cash: method(true),
      upi: method(false),
    },
    soldOut: soldOut.length,
    alerts,
  };
}
