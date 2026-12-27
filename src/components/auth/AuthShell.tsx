import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { Dabba } from "@/components/spice/Dabba";
import { SPICE, type Spice } from "@/components/spice/SpiceTile";
import { LangPicker, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Frame for the login and signup screens: the form, and on big screens the navy panel with the spice box beside it. */
export function AuthShell({
  title,
  sub,
  backHref = "/",
  children,
  footer,
}: {
  title: string;
  sub?: React.ReactNode;
  backHref?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-2xl bg-navy p-10 text-white shadow-float lg:flex xl:p-12">
        <Logo onDark className="self-start" />
        <p className="mt-auto max-w-[13ch] text-[clamp(2.4rem,3.6vw,3.5rem)] leading-[1.06] font-semibold tracking-[-0.04em] [&:is(:lang(hi),:lang(mr)):not(:lang(hi-Latn))]:leading-[1.3]">
          {t.landing.title.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
        <Dabba className="mt-10 -mr-24 -mb-52 w-[min(30rem,46vh)] self-end xl:w-[min(36rem,54vh)]" />
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center gap-2 px-3 lg:h-20 lg:px-8">
          <Link
            href={backHref}
            aria-label={t.common.back}
            className="inline-flex size-12 items-center justify-center rounded-full text-foreground outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/35"
          >
            <ArrowLeft className="size-6" />
          </Link>
          <LogoMark className="lg:hidden" />
          <LangPicker className="ml-auto" />
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-4 pb-8 lg:justify-center lg:pt-0 lg:pb-24">
          <div className="mb-1">
            <h1 className="title break-words text-foreground">{title}</h1>
            {sub && <p className="mt-1.5 text-[17px] text-[#55575e]">{sub}</p>}
          </div>
          {children}
          {footer && <p className="pt-1 text-center text-base text-[#55575e]">{footer}</p>}
        </main>
      </div>
    </div>
  );
}

export function FormCard({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-white/70 bg-card p-5 shadow-panel sm:p-6">{children}</div>;
}

/** The other way in: a card with a spice-coloured icon. */
export function DoorLink({ href, icon, spice, children }: { href: string; icon: React.ReactNode; spice: Spice; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-[22px] border border-white/70 bg-card p-3.5 shadow-panel transition-colors outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-ring/35"
    >
      <span aria-hidden className={cn("spice inline-flex size-12 shrink-0 items-center justify-center rounded-lg [&_svg]:size-6", SPICE[spice])}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-[17px] font-semibold text-foreground">{children}</span>
      <ArrowRight aria-hidden className="mr-1.5 size-5 text-primary transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

/** Link inside a sentence under the form */
export const textLink = "rounded-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/35";
