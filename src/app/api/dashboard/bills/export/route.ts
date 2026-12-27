import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { MANAGER_ROLES, requireStaff } from "@/lib/staff-auth";
import { csvFile } from "@/lib/csv";
import { istDateKey, TIME_ZONE } from "@/lib/dates";
import { round2 } from "@/lib/orders";
import { periodFor, RANGE_KEYS, type RangeKey } from "@/lib/ranges";
import { errMsg } from "@/i18n/server";

// GET /api/dashboard/bills/export?range=lastMonth - every paid bill in the range with its
// tax split in half (CGST and SGST), for the owner's accountant. No customer numbers in it.
export async function GET(req: Request) {
  try {
    const auth = await requireStaff(MANAGER_ROLES);
    if ("response" in auth) return auth.response;

    const raw = new URL(req.url).searchParams.get("range") as RangeKey;
    const p = periodFor(RANGE_KEYS.includes(raw) ? raw : "today");
    const bills = await prisma.bills.findMany({
      where: { restaurantId: auth.staff.restaurantId, createdAt: { gte: p.from, lt: p.to } },
      orderBy: { billNumber: "asc" },
      select: { billNumber: true, createdAt: true, tableNumber: true, subtotal: true, tax: true, totalAmount: true, paymentMethod: true, users: { select: { name: true } } },
    });

    const last = istDateKey(new Date(p.to.getTime() - 1));
    const first = istDateKey(p.from);
    return csvFile(`bills-${first === last ? first : `${first}-to-${last}`}`, [
      ["Bill no", "Date", "Time", "Table", "Before tax", "CGST", "SGST", "Total", "Paid by", "Taken by"],
      ...bills.map((b) => {
        const cgst = round2(b.tax / 2);
        return [
          b.billNumber,
          istDateKey(b.createdAt),
          b.createdAt.toLocaleTimeString("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" }),
          b.tableNumber,
          b.subtotal.toFixed(2),
          cgst.toFixed(2),
          round2(b.tax - cgst).toFixed(2),
          b.totalAmount.toFixed(2),
          b.paymentMethod === "UPI" ? "UPI" : "Cash",
          b.users?.name ?? "",
        ];
      }),
    ]);
  } catch (error) {
    console.error("Bills export error:", error);
    return NextResponse.json({ message: await errMsg("generic") }, { status: 500 });
  }
}
