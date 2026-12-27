"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Languages } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { LangContext, useLang, useT } from "./context";
import { HTML_LANG, LANG_COOKIE, LANG_NAMES, LANGS, PICKED_COOKIE, type Lang } from "./langs";

const YEAR = 365 * 24 * 60 * 60;
const writeCookie = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
};
const readCookie = (name: string) => document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1];

/**
 * Gives the screen its language. `lang` comes from the server (resolveLang).
 * `track`: keep the cookie in step with what's shown so API messages match;
 * only the innermost provider on a page should do this.
 */
export function LangProvider({ lang: serverLang, track = true, children }: { lang: Lang; track?: boolean; children: React.ReactNode }) {
  const router = useRouter();
  // Switch instantly on tap; the server catches up after refresh
  const [picked, setPicked] = useState<{ from: Lang; lang: Lang } | null>(null);
  const lang = picked && picked.from === serverLang ? picked.lang : serverLang;

  useEffect(() => {
    if (!track) return;
    document.documentElement.lang = HTML_LANG[lang];
    if (readCookie(PICKED_COOKIE) !== "1" && readCookie(LANG_COOKIE) !== lang) writeCookie(LANG_COOKIE, lang);
  }, [lang, track]);

  const setLang = useCallback(
    (next: Lang) => {
      writeCookie(LANG_COOKIE, next);
      writeCookie(PICKED_COOKIE, "1");
      setPicked({ from: serverLang, lang: next });
      router.refresh();
    },
    [router, serverLang]
  );

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export { useLang, useT };

/** The 4 languages to choose from. Opened by LangPicker or any menu. */
export function LangDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { lang, setLang } = useLang();
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.common.language}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              lang={HTML_LANG[l]}
              aria-pressed={l === lang}
              onClick={() => {
                onOpenChange(false);
                if (l !== lang) setLang(l);
              }}
              className={cn(
                "flex h-14 items-center justify-between rounded-lg border-[1.5px] px-5 text-lg font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/25",
                l === lang ? "border-primary bg-primary-soft text-primary-strong" : "border-border bg-white text-foreground hover:border-primary"
              )}
            >
              {LANG_NAMES[l]}
              {l === lang && <Check className="size-5" />}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Button showing the current language; opens the 4 choices. */
export function LangPicker({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { lang } = useLang();
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${t.common.language}: ${LANG_NAMES[lang]}`}
        className={cn(
          "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors outline-none hover:border-input hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/35",
          className
        )}
      >
        <Languages className="size-[18px]" />
        <span className={cn(compact && "max-sm:sr-only")}>{LANG_NAMES[lang]}</span>
      </button>
      <LangDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
