"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Languages, MessageCircle, Percent, Store, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { useT } from "@/i18n/client";
import { HTML_LANG, LANG_NAMES, LANGS, type Lang } from "@/i18n/langs";
import { send } from "@/lib/send";
import { cn, errorText } from "@/lib/utils";

type Profile = {
  name: string;
  ownerName: string;
  phone: string;
  address: string;
  logoUrl: string;
  taxRate: number;
  customerOtp: "OFF" | "OPTIONAL" | "REQUIRED";
  defaultLang: Lang;
};

function Section({ id, icon: Icon, title, hint, children }: { id: string; icon: LucideIcon; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 rounded-[22px] border-2 border-transparent bg-card p-4 shadow-panel target:border-primary md:rounded-2xl md:p-6"
    >
      <div className="mb-5 flex items-start gap-3.5">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="size-[18px]" />
        </span>
        <div className="min-w-0 self-center">
          <h2 id={`${id}-title`} className="text-lg leading-snug font-semibold tracking-[-0.015em] md:text-xl">
            {title}
          </h2>
          {hint && <p className="mt-0.5 text-[15px] text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** One big tappable choice. */
function Choice({ name, value, checked, title, hint, lang }: { name: string; value: string; checked: boolean; title: string; hint?: string; lang?: string }) {
  return (
    <label
      lang={lang}
      className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border-[1.5px] border-input bg-white p-3.5 transition-colors has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/35"
    >
      <input type="radio" name={name} value={value} defaultChecked={checked} className="mt-0.5 size-5 shrink-0 accent-primary outline-none" />
      <span className="min-w-0">
        <span className="block text-base leading-snug font-semibold text-foreground">{title}</span>
        {hint && <span className="mt-0.5 block text-sm text-[#55575e]">{hint}</span>}
      </span>
    </label>
  );
}

export function SettingsForm({ profile }: { profile: Profile }) {
  const t = useT();
  const st = t.dash.settings;
  const router = useRouter();
  // What the fields started with: a save refreshes `profile`, and must not touch what is typed
  const [initial] = useState(profile);
  const [logoUrl, setLogoUrl] = useState(initial.logoUrl);
  const [changed, setChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error(t.err.uploadFailed);
      setLogoUrl((await res.json()).url);
      setChanged(true);
    } catch (err) {
      setMessage({ tone: "error", text: errorText(err, t.err.uploadFailed) });
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const { taxRate, ...rest } = Object.fromEntries(new FormData(e.currentTarget));
      await send("/api/restaurant", { ...rest, taxRate: Number(taxRate), ...(logoUrl && { logoUrl }) }, "PUT");
      setChanged(false);
      setMessage({ tone: "success", text: st.saved });
      router.refresh();
    } catch (err) {
      setMessage({ tone: "error", text: errorText(err, st.saveFailed) });
    } finally {
      setSaving(false);
    }
  };

  const taxes = [
    { rate: 0, hint: st.taxNone },
    { rate: 5, hint: st.taxFive },
    { rate: 18, hint: st.taxEighteen },
  ];
  // Somebody set another rate earlier: keep it as a choice, don't change it for them
  if (!taxes.some((x) => x.rate === initial.taxRate)) taxes.push({ rate: initial.taxRate, hint: st.taxOwn });

  const nav = [
    { id: "restaurant", label: st.about },
    { id: "tax", label: st.taxTitle },
    { id: "whatsapp", label: st.waTitle },
    { id: "language", label: st.langTitle },
  ];

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title={st.title} />
      <nav aria-label={st.sections} className="hide-scrollbar fade-x -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0 md:[mask-image:none]">
        {nav.map((n) => (
          <a
            key={n.id}
            href={`#${n.id}`}
            className="inline-flex h-10 shrink-0 items-center rounded-full border border-border bg-card px-4 text-[15px] font-medium whitespace-nowrap text-[#55575e] outline-none hover:border-input hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/35"
          >
            {n.label}
          </a>
        ))}
      </nav>

      <form onSubmit={save} onChange={() => setChanged(true)} className="space-y-5">
        <Section id="restaurant" icon={Store} title={st.about}>
          <div className="flex items-center gap-4 rounded-xl bg-muted p-3.5">
            <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white text-[#a99f8c]">
              {logoUrl ? <img src={logoUrl} alt="" className="size-full object-cover" /> : <ImagePlus className="size-7" />}
            </span>
            <span className="space-y-2">
              <span className="block text-[15px] font-medium text-foreground">{st.logo}</span>
              <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring/35", uploading && "pointer-events-none opacity-60")}>
                {uploading ? t.dash.dish.uploading : logoUrl ? st.changeLogo : st.uploadLogo}
                <input type="file" accept="image/*" className="sr-only" onChange={uploadLogo} disabled={uploading} />
              </label>
            </span>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">{st.restaurantName}</Label>
              <Input id="name" name="name" defaultValue={initial.name} maxLength={80} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ownerName">{st.ownerName}</Label>
              <Input id="ownerName" name="ownerName" defaultValue={initial.ownerName} maxLength={60} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">{st.phone}</Label>
              <Input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={initial.phone} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">{st.address}</Label>
              <Input id="address" name="address" defaultValue={initial.address} required />
            </div>
          </div>
        </Section>

        <Section id="tax" icon={Percent} title={st.taxTitle} hint={st.taxHint}>
          <div role="radiogroup" aria-labelledby="tax-title" className={cn("grid gap-2.5", taxes.length > 3 ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
            {taxes.map((x) => (
              <Choice key={x.rate} name="taxRate" value={String(x.rate)} checked={x.rate === initial.taxRate} title={`${x.rate}%`} hint={x.hint} />
            ))}
          </div>
        </Section>

        <Section id="whatsapp" icon={MessageCircle} title={st.waTitle}>
          <div role="radiogroup" aria-labelledby="whatsapp-title" className="grid gap-2.5 sm:grid-cols-3">
            {[
              { value: "OFF", title: st.waOff, hint: st.waOffHint },
              { value: "OPTIONAL", title: st.waOptional, hint: st.waOptionalHint },
              { value: "REQUIRED", title: st.waRequired, hint: st.waRequiredHint },
            ].map((x) => (
              <Choice key={x.value} name="customerOtp" checked={initial.customerOtp === x.value} {...x} />
            ))}
          </div>
        </Section>

        <Section id="language" icon={Languages} title={st.langTitle} hint={st.langHint}>
          <div role="radiogroup" aria-labelledby="language-title" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {LANGS.map((l) => (
              <Choice key={l} name="defaultLang" value={l} checked={initial.defaultLang === l} title={LANG_NAMES[l]} lang={HTML_LANG[l]} />
            ))}
          </div>
        </Section>

        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <div
          className={cn(
            "flex items-center justify-end gap-4",
            // Follows the thumb once something changed, above the phone's bottom bar
            changed && "sticky bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+76px)] z-20 rounded-xl bg-navy p-2.5 pl-5 text-white shadow-float lg:bottom-5"
          )}
        >
          {changed && <span className="min-w-0 flex-1 text-[15px] font-medium">{st.notSaved}</span>}
          <Button type="submit" variant={changed ? "marigold" : "default"} disabled={saving || uploading}>
            {saving ? t.common.saving : t.common.save}
          </Button>
        </div>
      </form>
    </div>
  );
}
