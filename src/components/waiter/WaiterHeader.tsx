"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ArrowLeftRight, CircleSlash, Languages, LayoutDashboard, LayoutGrid, LogOut, Menu } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LangDialog, useLang, useT } from "@/i18n/client";
import { LANG_NAMES } from "@/i18n/langs";
import { cn } from "@/lib/utils";

export type WaiterHeaderInfo = {
  restaurantName: string;
  /** This number is also on another restaurant's staff list */
  canSwitch: boolean;
  /** Managers and owners also get a link to the dashboard */
  isManager: boolean;
};

const row =
  "flex min-h-14 w-full items-center gap-3.5 rounded-xl border border-border bg-white px-4 text-left text-[17px] font-medium text-foreground outline-none active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/35 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-primary";

/** `waiting`: how many guests need someone, shown on the Tables tab. */
export function WaiterHeader({ restaurantName, canSwitch, isManager, waiting = 0 }: WaiterHeaderInfo & { waiting?: number }) {
  const pathname = usePathname();
  const t = useT();
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const tabs = [
    { href: "/waiter", label: t.waiter.tabTables, icon: LayoutGrid, badge: waiting },
    { href: "/waiter/menu", label: t.waiter.tabSoldOut, icon: CircleSlash, badge: 0 },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 rounded-b-[22px] bg-navy text-white shadow-float">
        <div className="mx-auto flex h-[68px] max-w-5xl items-center gap-3 px-4">
          <LogoMark />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] leading-tight font-semibold tracking-[-0.02em]">{restaurantName}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#b4b6c6]">
              <span aria-hidden className="size-2 rounded-full bg-go" />
              {t.waiter.onDuty}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-label={t.panel.menu}
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-white/10 outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-marigold/70"
          >
            <Menu className="size-[22px]" />
          </button>
        </div>
      </header>

      {/* Thumb height on a phone, centred on a tablet */}
      <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex h-[68px] max-w-md gap-1 rounded-[22px] bg-navy p-1.5 shadow-float">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 items-center justify-center gap-2.5 rounded-xl text-base font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-marigold/70",
                active ? "bg-white/10 text-white [&_svg]:text-marigold" : "text-[#b4b6c6]"
              )}
            >
              <tab.icon className="size-[22px]" />
              {tab.label}
              {tab.badge > 0 && <span className="num inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-marigold px-1.5 text-[13px] font-bold text-navy">{tab.badge}</span>}
            </Link>
          );
        })}
      </nav>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{restaurantName}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2.5">
            {isManager && (
              <Link href="/dashboard" className={row}>
                <LayoutDashboard /> {t.nav.dashboard}
              </Link>
            )}
            {canSwitch && (
              <Link href="/waiter/login?switch=1" className={row}>
                <ArrowLeftRight /> {t.waiter.switch}
              </Link>
            )}
            <button
              type="button"
              className={row}
              onClick={() => {
                setOpen(false);
                setLangOpen(true);
              }}
            >
              <Languages />
              <span className="flex-1">{t.common.language}</span>
              <span className="text-[15px] font-normal text-muted-foreground">{LANG_NAMES[lang]}</span>
            </button>
            <button type="button" className={row} onClick={() => signOut({ callbackUrl: "/waiter/login" })}>
              <LogOut /> {t.common.logout}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <LangDialog open={langOpen} onOpenChange={setLangOpen} />
    </>
  );
}
