import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { MANAGER_ROLES, requireStaff } from "@/lib/staff-auth";
import { errMsg } from "@/i18n/server";

export type SearchResults = {
  dishes: { id: string; name: string; price: number; isVeg: boolean; isAvailable: boolean }[];
  tables: { id: string; tableNumber: string; label: string | null }[];
  bills: { id: string; billNumber: number; tableNumber: string; totalAmount: number; createdAt: string }[];
  customers: { id: string; phone: string }[];
};

const MAX_INT = 2147483647;

// GET /api/dashboard/search?q= - dishes, tables, bill numbers and customer phones for the search box
export async function GET(req: Request) {
  try {
    const auth = await requireStaff(MANAGER_ROLES);
    if ("response" in auth) return auth.response;
    const { restaurantId } = auth.staff;

    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 40);
    const empty: SearchResults = { dishes: [], tables: [], bills: [], customers: [] };
    if (!q) return NextResponse.json(empty);
    const digits = q.replace(/\D/g, "");
    const billNumber = digits ? Number(digits) : NaN;
    const like = { contains: q, mode: "insensitive" as const };

    const [dishes, tables, bills, customers] = await Promise.all([
      prisma.menu_items.findMany({
        where: { restaurantId, isActive: true, name: like },
        orderBy: { name: "asc" },
        take: 5,
        select: { id: true, name: true, price: true, isVeg: true, isAvailable: true },
      }),
      prisma.tables.findMany({
        where: { restaurantId, isActive: true, OR: [{ tableNumber: { startsWith: digits || q, mode: "insensitive" } }, { label: like }] },
        take: 5,
        select: { id: true, tableNumber: true, label: true },
      }),
      billNumber > 0 && billNumber <= MAX_INT
        ? prisma.bills.findMany({
            where: { restaurantId, billNumber },
            select: { id: true, billNumber: true, tableNumber: true, totalAmount: true, createdAt: true },
          })
        : [],
      digits.length >= 4
        ? prisma.customers.findMany({
            where: { restaurantId, phone: { contains: digits.slice(-10) } },
            orderBy: { lastSeenAt: "desc" },
            take: 5,
            select: { id: true, phone: true },
          })
        : [],
    ]);

    return NextResponse.json({ dishes, tables, bills, customers });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ message: await errMsg("loadFailed") }, { status: 500 });
  }
}
