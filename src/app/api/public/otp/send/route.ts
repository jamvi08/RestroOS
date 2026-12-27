import { NextResponse, NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { findTableByQr } from "@/lib/table-access";
import { tableAccess } from "@/lib/table-session";
import { cleanPhone, CUSTOMER_OTP_PURPOSE, issueOtp } from "@/lib/otp";
import { errMsg } from "@/i18n/server";

// Each code is a WhatsApp message from the shared number, so cap how many one table can ask for
const MAX_CODES_PER_TABLE = 6;
const TABLE_WINDOW_MS = 15 * 60 * 1000;

// WhatsApp can take a while to answer: see TIMEOUT_MS in lib/whatsapp.ts
export const maxDuration = 60;

// POST /api/public/otp/send { slug, token, phone } - customer asks for a WhatsApp code on the QR menu.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const table = await findTableByQr(body.slug, body.token);
    if (!table) {
      return NextResponse.json({ message: await errMsg("qrInvalid") }, { status: 404 });
    }
    if (table.restaurants.customerOtp === "OFF") {
      return NextResponse.json({ message: await errMsg("numberNotAsked") }, { status: 400 });
    }

    const phone = cleanPhone(body.phone);
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json({ message: await errMsg("invalidPhone") }, { status: 400 });
    }

    const { access } = await tableAccess(table.id);
    if (access === "TAKEN") {
      return NextResponse.json({ message: await errMsg("tableTaken"), code: "TABLE_TAKEN" }, { status: 403 });
    }

    const recent = await prisma.otp_verifications.count({
      where: { tableId: table.id, createdAt: { gt: new Date(Date.now() - TABLE_WINDOW_MS) } },
    });
    if (recent >= MAX_CODES_PER_TABLE) {
      return NextResponse.json({ message: await errMsg("tooManyCodes") }, { status: 429 });
    }

    const result = await issueOtp(phone, CUSTOMER_OTP_PURPOSE, table.id);
    if ("error" in result) return NextResponse.json({ message: result.error }, { status: result.status });

    return NextResponse.json({ success: true, devOtp: result.devOtp });
  } catch (error) {
    console.error("Customer send code error:", error);
    return NextResponse.json({ message: await errMsg("sendCodeFailed") }, { status: 500 });
  }
}
