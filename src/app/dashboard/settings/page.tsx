"use client";

import { useState, useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ImagePlus, Languages, MessageCircle } from "lucide-react";
import { useT } from "@/i18n/client";
import { HTML_LANG, LANG_NAMES, LANGS } from "@/i18n";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const t = useT();
  const st = t.dash.settings;
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error", text: string } | null>(null);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/restaurant");
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
        }
      } catch (error) {
        console.error("Failed to load profile", error);
      }
    }
    loadProfile();
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setIsUploading(true);
    setMessage(null);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      
      if (!res.ok) throw new Error(t.err.uploadFailed);
      
      const data = await res.json();
      setProfile({ ...profile, logoUrl: data.url });
      setMessage({ type: "success", text: st.logoUploaded });
    } catch (error: any) {
      setMessage({ type: "error", text: error.message || t.err.uploadFailed });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    // Add logoUrl if it was uploaded
    if (profile?.logoUrl) {
      data.logoUrl = profile.logoUrl;
    }

    try {
      const res = await fetch("/api/restaurant", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error(st.saveFailed);
      
      setMessage({ type: "success", text: st.saved });
      router.refresh();
    } catch (error: any) {
      setMessage({ type: "error", text: error.message || st.saveFailed });
    } finally {
      setIsLoading(false);
    }
  };

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-base text-muted-foreground">{t.common.loading}</div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 md:px-8 md:py-10">
      <PageHeader title={st.title} />

      <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
        {message && <Notice tone={message.type}>{message.text}</Notice>}

        <div className="flex items-center gap-4">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted">
            {profile.logoUrl ? (
              <img src={profile.logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="size-8 text-[#adb5bd]" />
            )}
          </div>
          <div className="space-y-2">
            <span className="block text-[15px] font-semibold text-foreground">{st.logo}</span>
            <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer", isUploading && "pointer-events-none opacity-60")}>
              {isUploading ? t.dash.dish.uploading : profile.logoUrl ? st.changeLogo : st.uploadLogo}
              <input type="file" accept="image/*" className="sr-only" onChange={handleLogoUpload} disabled={isUploading} />
            </label>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name">{st.restaurantName}</Label>
            <Input id="name" name="name" defaultValue={profile.name} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ownerName">{st.ownerName}</Label>
            <Input id="ownerName" name="ownerName" defaultValue={profile.ownerName} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">{st.phone}</Label>
            <Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={profile.phone} required />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="address">{st.address}</Label>
            <Input id="address" name="address" defaultValue={profile.address} required />
          </div>
        </div>

        <fieldset className="space-y-3 border-t border-border pt-5">
          <legend className="flex items-center gap-2 text-base font-bold text-foreground">
            <Languages className="size-5 text-primary" />
            {st.langTitle}
          </legend>
          <p className="text-[15px] text-muted-foreground">{st.langHint}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {LANGS.map((l) => (
              <label
                key={l}
                lang={HTML_LANG[l]}
                className="flex h-12 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-input px-3 text-base font-semibold has-checked:border-primary has-checked:bg-primary-soft"
              >
                <input
                  type="radio"
                  name="defaultLang"
                  value={l}
                  defaultChecked={(profile.defaultLang ?? "en") === l}
                  className="size-5 accent-[#d9480f]"
                />
                {LANG_NAMES[l]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3 border-t border-border pt-5">
          <legend className="flex items-center gap-2 text-base font-bold text-foreground">
            <MessageCircle className="size-5 text-success" />
            {st.waTitle}
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { value: "OFF", label: st.waOff, hint: st.waOffHint },
              { value: "OPTIONAL", label: st.waOptional, hint: st.waOptionalHint },
              { value: "REQUIRED", label: st.waRequired, hint: st.waRequiredHint },
            ].map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-input p-3 has-checked:border-primary has-checked:bg-primary-soft"
              >
                <input
                  type="radio"
                  name="customerOtp"
                  value={o.value}
                  defaultChecked={(profile.customerOtp ?? "OFF") === o.value}
                  className="mt-0.5 size-5 accent-[#d9480f]"
                />
                <span>
                  <span className="block text-base font-semibold text-foreground">{o.label}</span>
                  <span className="block text-sm text-muted-foreground">{o.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end border-t border-border pt-5">
          <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
            {isLoading ? t.common.saving : t.common.save}
          </Button>
        </div>
      </form>
    </div>
  );
}
