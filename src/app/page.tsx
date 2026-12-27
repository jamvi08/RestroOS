import Link from "next/link";
import { ArrowRight, BellRing, ChartNoAxesColumn, ChevronDown, Hand, Languages, QrCode, ReceiptIndianRupee, Smile } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Demo } from "@/components/landing/Demo";
import { Dabba, DABBA } from "@/components/spice/Dabba";
import { DotText } from "@/components/spice/DotText";
import { SPICE } from "@/components/spice/SpiceTile";
import { buttonVariants } from "@/components/ui/button";
import { LangPicker } from "@/i18n/client";
import { dict } from "@/i18n";
import { resolveLang } from "@/i18n/server";
import { cn } from "@/lib/utils";

// One part of the product per bowl, in the order of DABBA
const PARTS = [
  ["menu", QrCode],
  ["live", BellRing],
  ["bills", ReceiptIndianRupee],
  ["waiter", Hand],
  ["customers", Smile],
  ["sales", ChartNoAxesColumn],
  ["langs", Languages],
] as const;

const wrap = "mx-auto w-full max-w-[1180px] px-4 sm:px-6";
const quiet = "inline-flex min-h-11 items-center rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/35";

export default async function LandingPage() {
  const t = dict(await resolveLang());
  const l = t.landing;

  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className={cn(wrap, "flex h-[72px] items-center justify-between gap-3 lg:h-24")}>
        <Logo />
        <div className="flex items-center gap-2.5">
          <LangPicker compact />
          <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-5")}>
            {t.auth.login}
          </Link>
        </div>
      </header>

      <main>
        <section className={cn(wrap, "grid items-center gap-x-10 gap-y-12 pt-8 pb-16 lg:grid-cols-[1.12fr_1fr] lg:pt-6 lg:pb-28")}>
          <div>
            <h1 className="text-[clamp(3rem,1.2rem+7.4vw,6rem)] leading-[0.98] font-semibold tracking-[-0.055em] text-foreground [&:is(:lang(hi),:lang(mr)):not(:lang(hi-Latn))]:text-[clamp(2.6rem,1.2rem+5.6vw,4.9rem)] [&:is(:lang(hi),:lang(mr)):not(:lang(hi-Latn))]:leading-[1.24]">
              {l.title.map((line, i) => (
                <span key={line} className="rise block" style={{ "--i": i * 2 } as React.CSSProperties}>
                  {line}
                </span>
              ))}
            </h1>
            <p className="mt-6 max-w-[34rem] text-[19px] leading-[1.5] text-[#3f4148] lg:text-[21px]">{l.sub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className={cn(buttonVariants({ size: "lg" }), "max-sm:w-full")}>
                {t.auth.registerFree} <ArrowRight />
              </Link>
              <a href="#demo" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "max-sm:w-full")}>
                {l.seeHow} <ChevronDown />
              </a>
            </div>
            <p className="mt-4 flex flex-wrap gap-x-7 text-[17px]">
              <Link href="/waiter/login" className={quiet}>
                {t.auth.waiterLogin}
              </Link>
              <Link href="/login" className={quiet}>
                {t.auth.ownerLogin}
              </Link>
            </p>
          </div>
          <Dabba className="mx-auto max-w-[min(84vw,520px)]" icons={PARTS.map(([key, Icon]) => <Icon key={key} className="size-[34%]" strokeWidth={1.7} />)} />
        </section>

        <section id="demo" className={cn(wrap, "scroll-mt-6 pb-20 lg:pb-32")}>
          <h2 className="title mx-auto max-w-[20ch] text-center text-foreground">{l.demoTitle}</h2>
          <div className="mt-9 lg:mt-12">
            <Demo />
          </div>
        </section>

        {/* Set like a menu card: dish, dots, what it is */}
        <section className={cn(wrap, "pb-20 lg:pb-32")}>
          <div className="mx-auto max-w-[940px] rounded-[30px] border border-white/70 bg-card px-5 pt-9 pb-7 shadow-panel sm:px-12 sm:pt-14 sm:pb-12">
            <h2 className="title text-center text-foreground">{l.partsTitle}</h2>
            <ul className="mt-6 sm:mt-10">
              {PARTS.map(([key, Icon], i) => (
                <li key={key} className="flex items-start gap-4 border-b border-dashed border-input py-4 last:border-0 sm:items-center sm:py-5">
                  <span aria-hidden className={cn("spice inline-flex size-12 shrink-0 items-center justify-center rounded-full shadow-[inset_0_4px_8px_rgb(0_0_0/0.3)]", SPICE[DABBA[i]])}>
                    <Icon className="size-[22px]" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
                    <h3 className="text-[21px] leading-snug font-semibold tracking-[-0.025em] text-foreground sm:shrink-0 sm:text-2xl">{l.parts[key].name}</h3>
                    <span aria-hidden className="hidden min-w-6 flex-1 border-b-2 border-dotted border-[#cfc6b6] sm:block" />
                    <p className="mt-0.5 text-[17px] leading-snug text-[#55575e] sm:mt-0 sm:max-w-[25rem]">{l.parts[key].text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={cn(wrap, "pb-16 lg:pb-24")}>
          <div className="relative overflow-hidden rounded-[30px] bg-navy px-6 pt-10 pb-10 text-white shadow-float sm:px-12 sm:pt-14 sm:pb-14">
            <Dabba className="pointer-events-none absolute -right-28 -bottom-40 hidden w-[430px] opacity-95 lg:block" />
            <h2 className="title relative">{l.stepsTitle}</h2>
            <ol className="relative mt-9 grid gap-7 sm:grid-cols-3 lg:max-w-[680px]">
              {[t.auth.stepMenu, t.auth.stepQr, t.auth.stepOrders].map((step, i) => (
                <li key={step} className="flex items-center gap-5 sm:flex-col sm:items-start sm:gap-4">
                  <span className="w-9 shrink-0 text-marigold sm:w-auto">
                    <DotText value={`${i + 1}`} className="h-12 [animation:none]!" />
                  </span>
                  <span className="text-xl leading-snug font-semibold tracking-[-0.015em]">{step}</span>
                </li>
              ))}
            </ol>
            <Link href="/signup" className={cn(buttonVariants({ variant: "marigold", size: "lg" }), "relative mt-10 max-sm:w-full")}>
              {t.auth.registerFree} <ArrowRight />
            </Link>
          </div>
        </section>
      </main>

      <footer className={cn(wrap, "flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-input/60 py-8 text-base text-[#55575e]")}>
        <Logo />
        <nav className="flex flex-wrap gap-x-7">
          <Link href="/login" className={quiet}>
            {t.auth.ownerLogin}
          </Link>
          <Link href="/waiter/login" className={quiet}>
            {t.auth.waiterLogin}
          </Link>
        </nav>
        <p>© {new Date().getFullYear()} RestroOS</p>
      </footer>
    </div>
  );
}
