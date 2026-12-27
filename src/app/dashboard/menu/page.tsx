import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { dishTotals, quietDishes } from "@/lib/insights";
import { periodFor } from "@/lib/ranges";
import { pickRange } from "@/components/dashboard/RangeTabs";
import { MenuBoard } from "@/components/menu/MenuBoard";
import { MENU_VIEWS } from "@/components/menu/views";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [{ restaurantId, currency }, params] = await Promise.all([requireManagerPage(), searchParams]);
  const month = periodFor("30d");
  const [dishes, categories, sold, quiet] = await Promise.all([
    prisma.menu_items.findMany({
      where: { restaurantId, isActive: true },
      // Same order as the guests see
      orderBy: [{ categories: { displayOrder: "asc" } }, { categories: { createdAt: "asc" } }, { displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, description: true, price: true, categoryId: true, imageUrl: true, isVeg: true, isSpicy: true, isBestseller: true, isAvailable: true, categories: { select: { name: true } } },
    }),
    prisma.categories.findMany({ where: { restaurantId, isActive: true }, orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }], select: { id: true, name: true } }),
    dishTotals(restaurantId, month),
    quietDishes(restaurantId, month.from),
  ]);

  const count = new Map(sold.map((d) => [d.menuItemId, d.qty]));
  const quietIds = new Set(quiet.map((d) => d.id));
  const show = pickRange(params.show, MENU_VIEWS);
  const q = typeof params.q === "string" ? params.q.slice(0, 60) : "";

  return (
    <MenuBoard
      // A search result or a tip can open this page with a filter already on
      key={`${show}|${q}`}
      startView={show}
      startSearch={q}
      currency={currency}
      categories={categories}
      dishes={dishes.map(({ categories: c, ...d }) => ({ ...d, category: c.name, description: d.description ?? "", imageUrl: d.imageUrl ?? "", sold: count.get(d.id) ?? 0, quiet: quietIds.has(d.id) }))}
    />
  );
}
