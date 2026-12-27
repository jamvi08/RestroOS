"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/ui/otp-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Notice } from "@/components/ui/notice";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useT } from "@/i18n/client";
import { send } from "@/lib/send";
import { errorText } from "@/lib/utils";

/**
 * WhatsApp number + 6-digit code on the QR menu. The restaurant decides whether
 * it's optional (Skip button) or required before ordering.
 */
export function VerifyPhone({
  open,
  onOpenChange,
  slug,
  token,
  restaurantName,
  required,
  onVerified,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  token: string;
  restaurantName: string;
  required: boolean;
  onVerified: () => void;
}) {
  const T = useT();
  const t = { ...T.common, ...T.customer };
  const [step, setStep] = useState<"PHONE" | "CODE">("PHONE");
  const [phone, setPhone] = useState("");
  const [offers, setOffers] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  // It opens by itself after the scan: focus the sheet, not the field, or the keyboard would cover the menu
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (!/^[6-9]\d{9}$/.test(phone)) return setError(t.invalidPhone);
    setBusy(true);
    setDevOtp(null);
    try {
      const data = await send<{ devOtp?: string }>("/api/public/otp/send", { slug, token, phone });
      if (data.devOtp) setDevOtp(data.devOtp);
      setOtp("");
      setCountdown(60);
      setStep("CODE");
    } catch (err) {
      setError(errorText(err, t.error));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string) => {
    setError(null);
    setBusy(true);
    try {
      await send("/api/public/otp/verify", { slug, token, phone, otp: code, offers });
      setStep("PHONE");
      setOtp("");
      onVerified();
    } catch (err) {
      setError(errorText(err, t.error));
    } finally {
      setBusy(false);
    }
  };

  const onOtpChange = (digits: string) => {
    setOtp(digits);
    if (digits.length === 6 && !busy) void verify(digits);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent ref={sheet} initialFocus={sheet}>
        <DialogHeader>
          <DialogTitle>{step === "PHONE" ? t.verifyTitle : t.code}</DialogTitle>
          {(step === "CODE" || required) && (
            <DialogDescription>{step === "PHONE" ? t.verifyRequired : t.codeSentTo(phone)}</DialogDescription>
          )}
        </DialogHeader>

        {error && <Notice>{error}</Notice>}

        {step === "PHONE" ? (
          <form onSubmit={sendCode} className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor="customer-phone">{t.whatsapp}</Label>
              <PhoneInput id="customer-phone" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} required className="h-14 rounded-xl" />
            </div>
            {/* Unticked by default: offers only with a clear yes */}
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-foreground">
              <input type="checkbox" checked={offers} onChange={(e) => setOffers(e.target.checked)} className="size-[22px] shrink-0 accent-primary" />
              {t.offersOptIn(restaurantName)}
            </label>
            <Button type="submit" variant="success" size="lg" className="w-full" disabled={busy || phone.length !== 10}>
              <MessageCircle />
              {busy ? t.sending : t.getCode}
            </Button>
            {!required && (
              <Button type="button" variant="ghost" size="lg" className="w-full" onClick={() => onOpenChange(false)}>
                {t.skip}
              </Button>
            )}
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (otp.length === 6) void verify(otp);
            }}
            className="flex flex-col gap-4"
          >
            {devOtp && (
              <Notice tone="info">
                {t.testCode}{" "}
                <button type="button" onClick={() => onOtpChange(devOtp)} className="num rounded-md bg-white px-2 py-0.5 font-semibold underline">
                  {devOtp}
                </button>
              </Notice>
            )}
            <OtpInput aria-label={t.code} autoFocus value={otp} onDigits={onOtpChange} />
            <div className="flex items-center justify-between gap-3 text-base">
              <button type="button" onClick={() => setStep("PHONE")} className="min-h-11 rounded-md font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/35">
                {t.changeNumber}
              </button>
              {countdown > 0 ? (
                <span className="text-[#55575e]">{t.resendIn(String(countdown).padStart(2, "0"))}</span>
              ) : (
                <button type="button" onClick={() => sendCode()} disabled={busy} className="inline-flex min-h-11 items-center gap-1.5 rounded-md font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/35">
                  <RefreshCw className="size-4" /> {t.resend}
                </button>
              )}
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={busy || otp.length !== 6}>
              {busy ? t.sending : t.verify}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
