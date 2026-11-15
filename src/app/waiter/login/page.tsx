"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { ChevronRight, MessageCircle, RefreshCw, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { Notice } from "@/components/ui/notice";
import { AuthShell, FormCard } from "@/components/auth/AuthShell";
import { useT } from "@/i18n/client";
import { errorText } from "@/lib/utils";

// PHONE: type mobile number. CODE: 6-digit WhatsApp code.
// PICK: works at more than one restaurant, choose which one (also used for "Switch restaurant").
type Step = "PHONE" | "CODE" | "PICK";
type StaffRestaurant = { userId: string; restaurantName: string; role: string };

const REMEMBER_KEY = "restro.waiterLogin";
async function postJson(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "");
  return data;
}

export default function WaiterLoginPage() {
  const router = useRouter();
  const t = useT();
  const errorMessage = (err: unknown) => errorText(err, t.common.error);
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
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const logIn = async (withTicket: string, userId: string) => {
    const res = await signIn("credentials", { redirect: false, type: "staff-ticket", ticket: withTicket, userId });
    if (res?.error) throw new Error(res.error);
    router.push("/waiter");
    router.refresh();
  };

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (cleanedPhone.length !== 10) return setError(t.err.invalidPhone);

    setIsLoading(true);
    setDevOtp(null);
    try {
      const data = await postJson("/api/auth/staff/send-code", { phone: cleanedPhone });
      if (data.devOtp) setDevOtp(data.devOtp);
      try {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify({ phone: cleanedPhone }));
      } catch {
        // not critical
      }
      setOtp("");
      setCountdown(60);
      setStep("CODE");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const verify = async (code: string) => {
    setError(null);
    setIsLoading(true);
    try {
      const data = await postJson("/api/auth/staff/verify", { phone: cleanedPhone, otp: code });
      setTicket(data.ticket);
      if (data.restaurants.length === 1) {
        await logIn(data.ticket, data.restaurants[0].userId);
        return;
      }
      setRestaurants(data.restaurants);
      setStep("PICK");
      setIsLoading(false);
    } catch (err) {
      setError(errorMessage(err));
      setIsLoading(false);
    }
  };

  const onOtpChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setOtp(digits);
    // No extra button tap: check the code as soon as all 6 digits are in
    if (digits.length === 6 && !isLoading) void verify(digits);
  };

  const pick = async (userId: string) => {
    setError(null);
    setIsLoading(true);
    try {
      await logIn(ticket, userId);
    } catch (err) {
      setError(errorMessage(err));
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title={t.auth.waiterLogin}
      backLabel={t.common.back}
      footer={
        <Link href="/login" className="font-semibold text-primary hover:underline">
          {t.auth.ownerLogin}
        </Link>
      }
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Store className="size-8" />
        </span>
        <h1 className="text-2xl font-bold text-foreground">
          {step === "PHONE" ? t.auth.waiterLogin : step === "CODE" ? t.common.code : t.auth.pickRestaurant}
        </h1>
        {step === "CODE" && <p className="max-w-sm text-base text-muted-foreground">{t.common.codeSentTo(cleanedPhone)}</p>}
      </div>

      {error && <Notice>{error}</Notice>}

      {step === "PHONE" && (
        <FormCard>
          <form onSubmit={sendCode} className="flex flex-col gap-5">
            <div className="space-y-2">
              <Label htmlFor="waiter-phone">{t.common.mobile}</Label>
              <PhoneInput
                id="waiter-phone"
                placeholder="98765 43210"
                autoFocus
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                required
              />
            </div>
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
            className="flex flex-col gap-5"
          >
            {devOtp && (
              <Notice tone="info">
                <p>
                  {t.common.testCode}{" "}
                  <button
                    type="button"
                    onClick={() => onOtpChange(devOtp)}
                    className="rounded-md bg-card px-2 py-0.5 font-mono font-bold tracking-wider text-foreground underline"
                  >
                    {devOtp}
                  </button>
                </p>
              </Notice>
            )}

            <div className="space-y-2">
              <Label htmlFor="otp-input" className="sr-only">{t.common.code}</Label>
              <Input
                id="otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                placeholder="------"
                value={otp}
                onChange={(e) => onOtpChange(e.target.value)}
                required
                className="h-14 text-center font-mono text-2xl font-bold tracking-[0.6em]"
              />
              <div className="flex items-center justify-between pt-1 text-[15px]">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("PHONE");
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  {t.common.changeNumber}
                </button>
                {countdown > 0 ? (
                  <span className="font-semibold tabular-nums text-muted-foreground">{t.common.resendIn(String(countdown).padStart(2, "0"))}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => sendCode()}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                  >
                    <RefreshCw className="size-4" /> {t.common.resend}
                  </button>
                )}
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isLoading || otp.length !== 6}>
              {isLoading ? (
                <>
                  <RefreshCw className="animate-spin" /> {t.auth.loggingIn}
                </>
              ) : (
                t.auth.login
              )}
            </Button>
          </form>
        </FormCard>
      )}

      {step === "PICK" && (
        <div className="flex flex-col gap-3">
          {restaurants.map((r) => {
            const current = r.userId === currentUserId;
            return (
              <button
                key={r.userId}
                type="button"
                disabled={isLoading || current}
                onClick={() => pick(r.userId)}
                className="flex items-center gap-4 rounded-2xl border-[1.5px] border-input bg-card p-4 text-left transition-colors hover:border-primary disabled:opacity-60"
              >
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-lg font-bold text-primary">
                  {r.restaurantName.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-bold text-foreground">{r.restaurantName}</span>
                  <span className="block text-[15px] text-muted-foreground">
                    {current ? t.auth.youAreHere : r.role === "WAITER" ? t.auth.roleWaiter : r.role === "MANAGER" ? t.auth.roleManager : t.auth.roleOwner}
                  </span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground" />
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
