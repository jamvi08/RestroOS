"use client";

import { signOut } from "next-auth/react";
import { CircleX, Hourglass, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { LangPicker, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** What a new owner sees until the platform admin has said yes (or no). */
export function PendingApproval({ restaurantName, rejected }: { restaurantName: string; rejected: boolean }) {
  const t = useT();
  const Icon = rejected ? CircleX : Hourglass;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-20 w-full max-w-5xl items-center justify-between px-4 md:px-8">
        <Logo href="/" />
        <div className="flex items-center gap-2">
          <LangPicker compact />
          <Button variant="outline" size="sm" onClick={() => signOut({ callbackUrl: "/" })}>
            <LogOut /> <span className="max-[359px]:sr-only">{t.common.logout}</span>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 pb-24 text-center">
        <span className={cn("inline-flex size-20 items-center justify-center rounded-2xl", rejected ? "spice spice-mirchi" : "spice spice-haldi")}>
          <Icon className="size-9" />
        </span>
        <h1 className="mt-7 text-[28px] leading-tight font-semibold tracking-[-0.03em] md:text-4xl">{rejected ? t.auth.rejectedTitle(restaurantName) : t.auth.waitingTitle}</h1>
        <p className="mt-3 max-w-sm text-[17px] text-[#55575e]">{rejected ? t.auth.rejectedText : t.auth.waitingText(restaurantName)}</p>
      </main>
    </div>
  );
}
