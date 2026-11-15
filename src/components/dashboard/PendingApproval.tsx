"use client";

import { signOut } from "next-auth/react";
import { Clock, LogOut, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { LangPicker, useT } from "@/i18n/client";

export function PendingApproval({
  restaurantName,
  rejected,
}: {
  restaurantName: string;
  rejected: boolean;
}) {
  const t = useT();
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-4">
          <Logo href="/" />
          <div className="flex items-center gap-2">
            <LangPicker compact />
            <Button variant="outline" size="sm" onClick={() => signOut({ callbackUrl: "/" })}>
              <LogOut />
              {t.common.logout}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
        <span
          className={
            rejected
              ? "inline-flex size-16 items-center justify-center rounded-full bg-destructive-soft text-destructive"
              : "inline-flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary"
          }
        >
          {rejected ? <XCircle className="size-8" /> : <Clock className="size-8" />}
        </span>

        {rejected ? (
          <>
            <h1 className="text-2xl font-bold text-foreground">{t.auth.rejectedTitle(restaurantName)}</h1>
            <p className="max-w-sm text-base text-muted-foreground">{t.auth.rejectedText}</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-foreground">{t.auth.waitingTitle}</h1>
            <p className="max-w-sm text-base text-muted-foreground">{t.auth.waitingText(restaurantName)}</p>
          </>
        )}
      </main>
    </div>
  );
}
