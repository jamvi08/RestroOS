import { NextResponse } from "next/server";
import { MANAGER_ROLES, requireStaff } from "@/lib/staff-auth";
import { getPulse } from "@/lib/pulse";
import { errMsg } from "@/i18n/server";

// GET /api/dashboard/pulse - what's happening right now: tables, waiting orders and
// calls, today's money, and the owner's "needs you" list. Polled by the panel.
export async function GET() {
  try {
    const auth = await requireStaff(MANAGER_ROLES);
    if ("response" in auth) return auth.response;
    return NextResponse.json(await getPulse(auth.staff.restaurantId));
  } catch (error) {
    console.error("Pulse error:", error);
    return NextResponse.json({ message: await errMsg("loadFailed") }, { status: 500 });
  }
}
