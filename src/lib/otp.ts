import { randomInt } from "node:crypto";
import prisma from "@/lib/prisma";
import { sendWhatsAppText, WhatsAppError } from "@/lib/whatsapp";
import { apiT, errMsg } from "@/i18n/server";

/** A waiter logging in with their mobile number. */
export const STAFF_OTP_PURPOSE = "STAFF_LOGIN";
/** A diner verifying their number on the table QR menu. */
export const CUSTOMER_OTP_PURPOSE = "CUSTOMER_LOGIN";

const COOLDOWN_MS = 60 * 1000;
const VALID_MS = 10 * 60 * 1000;

export const cleanPhone = (phone: unknown) => (typeof phone === "string" ? phone.replace(/\D/g, "").slice(-10) : "");

/**
 * Creates a 6-digit code and sends it on WhatsApp. One try per phone per minute.
 * Throws if the code couldn't be sent. `devOtp` is only set in development, when nothing
 * was really sent, so the screen can show the code.
 */
export async function issueOtp(phone: string, purpose: string, tableId?: string) {
  const { err, wa } = await apiT();
  const recent = await prisma.otp_verifications.findFirst({
    where: { phone, createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (recent) {
    const wait = Math.ceil((COOLDOWN_MS - (Date.now() - recent.createdAt.getTime())) / 1000);
    return { error: err.waitSeconds(wait), status: 429 } as const;
  }

  const otp = randomInt(100000, 1000000).toString();
  const { id } = await prisma.otp_verifications.create({
    data: { phone, otp, purpose, tableId, expiresAt: new Date(Date.now() + VALID_MS) },
    select: { id: true },
  });

  let simulated: boolean;
  try {
    // The code arrives in the language of the screen that asked for it
    ({ simulated } = await sendWhatsAppText(phone, wa.otp(otp)));
  } catch (e) {
    // This code never went out, so an earlier one that did arrive keeps working
    await prisma.otp_verifications.update({ where: { id }, data: { isUsed: true } });
    if (e instanceof WhatsAppError && e.code === "rate_limited") {
      // The gateway's hourly limit: trying again in a minute won't help
      console.error("Code not sent:", e.message);
      return { error: tableId ? err.tooManyCodes : err.codeLimit, status: 429 } as const;
    }
    throw e;
  }

  // Older unused codes stop working, so only the newest one counts
  await prisma.otp_verifications.updateMany({
    where: { phone, purpose, isUsed: false, id: { not: id } },
    data: { isUsed: true },
  });

  // Test mode only: the code is shown on screen, which must never happen on the live site
  return { devOtp: simulated && process.env.NODE_ENV !== "production" ? otp : undefined } as const;
}

/**
 * Checks a WhatsApp OTP for this phone and marks it used if it matches.
 * Returns an error message for the user, or null when the code is valid.
 */
export async function consumeOtp(phone: string, purpose: string, otp: string): Promise<string | null> {
  const verification = await prisma.otp_verifications.findFirst({
    where: {
      phone,
      purpose,
      isUsed: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!verification) {
    return await errMsg("codeExpired");
  }

  if (verification.attempts >= 5) {
    return await errMsg("tooManyTries");
  }

  if (verification.otp !== otp.trim()) {
    await prisma.otp_verifications.update({
      where: { id: verification.id },
      data: { attempts: { increment: 1 } },
    });
    return await errMsg("wrongCode");
  }

  // Conditional update so the same code can't be used twice at once
  const used = await prisma.otp_verifications.updateMany({
    where: { id: verification.id, isUsed: false },
    data: { isUsed: true },
  });
  if (used.count === 0) return await errMsg("codeUsed");

  return null;
}
