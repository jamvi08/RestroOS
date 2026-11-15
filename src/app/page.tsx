import Link from "next/link";
import { ArrowRight, BellRing, BookOpen, ChevronRight, LogIn, MessageCircle, QrCode } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { LangPicker } from "@/i18n/client";
import { resolveLang } from "@/i18n/server";
import { dict } from "@/i18n";

export default async function LandingPage() {
  const t = dict(await resolveLang());
  const steps = [
    { icon: BookOpen, title: t.auth.stepMenu },
    { icon: QrCode, title: t.auth.stepQr },
    { icon: BellRing, title: t.auth.stepOrders },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
          <Logo />
          <div className="flex items-center gap-2">
            <LangPicker compact />
            <Link href="/login" className={cn(buttonVariants({ variant: "outline-primary", size: "sm" }))}>
              <LogIn />
              {t.auth.login}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-xl flex-col gap-8 px-4 py-10 md:py-16">
        <div className="space-y-3 text-center">
          <h1 className="text-[2rem] leading-tight font-bold tracking-tight text-foreground md:text-5xl">{t.auth.landingTitle}</h1>
          <p className="text-lg text-muted-foreground">{t.auth.landingSub}</p>
        </div>

        <ol className="grid grid-cols-3 gap-3">
          {steps.map((step, i) => (
            <li key={step.title} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                <step.icon className="size-6" />
              </span>
              <span className="text-sm font-bold text-muted-foreground">{i + 1}</span>
              <span className="text-[15px] font-semibold text-foreground">{step.title}</span>
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-3">
          <Link href="/signup" className={buttonVariants({ size: "lg" })}>
            {t.auth.registerFree}
            <ArrowRight />
          </Link>
          <Link href="/login" className={buttonVariants({ variant: "outline-primary", size: "lg" })}>
            {t.auth.ownerLogin}
          </Link>
          <Link
            href="/waiter/login"
            className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-success"
          >
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
              <MessageCircle className="size-6" />
            </span>
            <span className="flex-1 text-base font-semibold text-foreground">{t.auth.waiterLogin}</span>
            <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </main>

      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">© {new Date().getFullYear()} RestroOS</footer>
    </div>
  );
}
