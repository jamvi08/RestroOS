import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { formatDay, formatTime, istDateKey } from "@/lib/dates";
import { staffTotals } from "@/lib/insights";
import { periodFor } from "@/lib/ranges";
import { RefreshOnActivity } from "@/components/dashboard/PulseProvider";
import { StaffBoard } from "@/components/dashboard/StaffBoard";

const RANK = { ADMIN: 0, MANAGER: 1, WAITER: 2, SUPERADMIN: 3 };

export default async function StaffPage() {
  const [{ restaurantId, currency, lang }, session] = await Promise.all([requireManagerPage(), getServerSession(authOptions)]);
  const [staff, today, month, lastBills] = await Promise.all([
    prisma.users.findMany({ where: { restaurantId }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, phone: true, email: true, role: true, isActive: true } }),
    staffTotals(restaurantId, periodFor("today")),
    staffTotals(restaurantId, periodFor("30d")),
    prisma.bills.groupBy({ by: ["staffId"], where: { restaurantId, staffId: { not: null } }, _max: { createdAt: true } }),
  ]);
  const todayKey = istDateKey(new Date());

  return (
    <>
      <RefreshOnActivity />
      <StaffBoard
        currency={currency}
        me={session?.user?.id ?? ""}
        staff={staff
          .sort((a, b) => Number(b.isActive) - Number(a.isActive) || RANK[a.role] - RANK[b.role])
          .map((s) => {
            const now = today.find((x) => x.staffId === s.id);
            const all = month.find((x) => x.staffId === s.id);
            const last = lastBills.find((x) => x.staffId === s.id)?._max.createdAt;
            return {
              ...s,
              today: { bills: now?.bills ?? 0, total: now?.total ?? 0 },
              month: { bills: all?.bills ?? 0, total: all?.total ?? 0 },
              lastBill: last ? (istDateKey(last) === todayKey ? formatTime(last, lang) : formatDay(last, lang)) : null,
            };
          })}
      />
    </>
  );
}
