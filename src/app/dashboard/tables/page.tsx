import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { perTable } from "@/lib/insights";
import { periodFor } from "@/lib/ranges";
import { TablesBoard } from "@/components/tables/TablesBoard";

export default async function TablesPage() {
  const { restaurantId, restaurantName, currency } = await requireManagerPage();
  const [tables, restaurant, stats] = await Promise.all([
    prisma.tables.findMany({ where: { restaurantId, isActive: true }, select: { id: true, tableNumber: true, label: true, capacity: true, qrCodeToken: true } }),
    prisma.restaurants.findUniqueOrThrow({ where: { id: restaurantId }, select: { slug: true } }),
    perTable(restaurantId, periodFor("30d")),
  ]);

  return (
    <TablesBoard
      slug={restaurant.slug}
      restaurantName={restaurantName}
      currency={currency}
      tables={tables
        .map((x) => {
          const s = stats.find((r) => r.tableId === x.id);
          return { ...x, label: x.label ?? "", bills: s?.bills ?? 0, sales: s?.total ?? 0, mins: s ? Math.round(s.mins) : null };
        })
        // Table 2 before Table 10
        .sort((a, b) => a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true }))}
    />
  );
}
