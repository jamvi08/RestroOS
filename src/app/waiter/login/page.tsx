"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { ArrowRight, Loader2, MessageCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { OtpInput } from "@/components/ui/otp-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { AuthShell, FormCard, textLink } from "@/components/auth/AuthShell";
import { useT } from "@/i18n/client";
import { send } from "@/lib/send";
import { errorText } from "@/lib/utils";

// PHONE: type mobile number. CODE: 6-digit WhatsApp code.
// PICK: works at more than one restaurant, choose which one (also used for "Switch restaurant").
type Step = "PHONE" | "CODE" | "PICK";
type StaffRestaurant = { userId: string; restaurantName: string; role: string };

const REMEMBER_KEY = "restro.waiterLogin";

export default function WaiterLoginPage() {
  const router = useRouter();
  const t = useT();
  const [step, setStep] = useState<Step>("PHONE");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [ticket, setTicket] = useState("");
  const [restaurants, setRestaurants] = useState<StaffRestaurant[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  const cleanedPhone = phone.replace(/\D/g, "").slice(-10);

  // Same phone every day: fill it in from last time. "?switch=1" (from the waiter
  // header) skips straight to choosing another restaurant.
  // Done after mount because localStorage doesn't exist during the server render.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(REMEMBER_KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from browser storage
      if (saved?.phone) setPhone(saved.phone);
    } catch {
      // storage blocked or empty: start blank
    }

    if (new URLSearchParams(window.location.search).get("switch") !== "1") return;
    fetch("/api/auth/staff/restaurants", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setTicket(data.ticket);
        setRestaurants(data.restaurants);
        setCurrentUserId(data.currentUserId);
        setStep("PICK");
      })
      .catch(() => {
        // fall back to the normal login
      });
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  /** One request at a time; a failure shows its message and frees the buttons. */
  const run = async (work: () => Promise<void>) => {
    setError(null);
    setIsLoading(true);
    try {
      await work();
    } catch (err) {
      setError(errorText(err, t.common.error));
      setIsLoading(false);
    }
  };

  const logIn = async (withTicket: string, userId: string) => {
    const res = await signIn("credentials", { redirect: false, type: "staff-ticket", ticket: withTicket, userId });
    if (res?.error) throw new Error(res.error);
    router.push("/waiter");
    router.refresh();
  };

  const sendCode = () =>
    run(async () => {
      setDevOtp(null);
      const data = await send<{ devOtp?: string }>("/api/auth/staff/send-code", { phone: cleanedPhone });
      if (data.devOtp) setDevOtp(data.devOtp);
      try {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify({ phone: cleanedPhone }));
      } catch {
        // not critical
      }
      setOtp("");
      setCountdown(60);
      setStep("CODE");
      setIsLoading(false);
    });

  const verify = (code: string) =>
    run(async () => {
      const data = await send<{ ticket: string; restaurants: StaffRestaurant[] }>("/api/auth/staff/verify", { phone: cleanedPhone, otp: code });
      if (data.restaurants.length === 1) return logIn(data.ticket, data.restaurants[0].userId);
      setTicket(data.ticket);
      setRestaurants(data.restaurants);
      setStep("PICK");
      setIsLoading(false);
    });

  const onOtpChange = (digits: string) => {
    setOtp(digits);
    // No extra button tap: check the code as soon as all 6 digits are in
    if (digits.length === 6 && !isLoading) void verify(digits);
  };

  return (
    <AuthShell
      title={step === "PHONE" ? t.auth.waiterLogin : step === "CODE" ? t.common.code : t.auth.pickRestaurant}
      sub={step === "CODE" ? t.common.codeSentTo(cleanedPhone) : undefined}
      footer={
        step === "PHONE" && (
          <Link href="/login" className={textLink}>
            {t.auth.ownerLogin}
          </Link>
        )
      }
    >
      {step === "PHONE" && (
        <FormCard>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendCode();
            }}
            className="flex flex-col gap-5"
          >
            <div className="space-y-2">
              <Label htmlFor="waiter-phone">{t.common.mobile}</Label>
              <PhoneInput id="waiter-phone" placeholder="98765 43210" autoFocus value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} required className="h-14" />
            </div>
            {error && <Notice>{error}</Notice>}
            <Button type="submit" variant="success" size="lg" className="w-full" disabled={isLoading || cleanedPhone.length !== 10}>
              <MessageCircle />
              {isLoading ? t.common.sending : t.common.getCode}
            </Button>
          </form>
        </FormCard>
      )}

      {step === "CODE" && (
        <FormCard>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (otp.length === 6) void verify(otp);
            }}
            className="flex flex-col gap-4"
          >
            {devOtp && (
              <Notice tone="info">
                {t.common.testCode}{" "}
                <button type="button" onClick={() => onOtpChange(devOtp)} className="num rounded-md bg-card px-2 py-0.5 font-semibold tracking-wider text-foreground underline">
                  {devOtp}
                </button>
              </Notice>
            )}
            <OtpInput id="otp-input" aria-label={t.common.code} autoFocus value={otp} onDigits={onOtpChange} required />
            {error && <Notice>{error}</Notice>}
            <Button type="submit" size="lg" className="w-full" disabled={isLoading || otp.length !== 6}>
              {isLoading && <Loader2 className="animate-spin" />}
              {isLoading ? t.auth.loggingIn : t.auth.login}
            </Button>
            <div className="flex min-h-11 items-center justify-between gap-3 text-base">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("PHONE");
                }}
                className={textLink}
              >
                {t.common.changeNumber}
              </button>
              {countdown > 0 ? (
                <span className="num text-[15px] text-[#55575e]">{t.common.resendIn(String(countdown).padStart(2, "0"))}</span>
              ) : (
                <button type="button" onClick={() => void sendCode()} disabled={isLoading} className={`inline-flex items-center gap-1.5 ${textLink}`}>
                  <RefreshCw aria-hidden className="size-4" /> {t.common.resend}
                </button>
              )}
            </div>
          </form>
        </FormCard>
      )}

      {step === "PICK" && (
        <div className="flex flex-col gap-3">
          {error && <Notice>{error}</Notice>}
          {restaurants.map((r) => {
            const current = r.userId === currentUserId;
            return (
              <button
                key={r.userId}
                type="button"
                disabled={isLoading || current}
                onClick={() => void run(() => logIn(ticket, r.userId))}
                className="flex items-center gap-4 rounded-[22px] border border-white/70 bg-card p-4 text-left shadow-panel transition-colors outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-ring/35 disabled:bg-card/60 disabled:shadow-none"
              >
                <span aria-hidden className="inline-flex size-[52px] shrink-0 items-center justify-center rounded-lg bg-marigold text-xl font-bold text-navy">
                  {[...r.restaurantName][0]?.toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-semibold tracking-[-0.015em] text-foreground">{r.restaurantName}</span>
                  <span className="block text-base text-[#55575e]">{current ? t.auth.youAreHere : r.role === "WAITER" ? t.auth.roleWaiter : r.role === "MANAGER" ? t.auth.roleManager : t.auth.roleOwner}</span>
                </span>
                {!current && <ArrowRight aria-hidden className="size-5 text-primary" />}
              </button>
            );
          })}
          {currentUserId && (
            <Button variant="outline" size="lg" onClick={() => router.push("/waiter")}>
              {t.auth.backToTables}
            </Button>
          )}
        </div>
      )}
    </AuthShell>
  );
}
