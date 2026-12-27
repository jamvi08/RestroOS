"use client";

import Link from "next/link";
import { BellRing, Camera, CircleSlash, Clock, CookingPot, Frown, MessageCircle, Smartphone, UserPlus, Utensils, X, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { usePulse } from "@/components/dashboard/PulseProvider";
import { useT } from "@/i18n/client";
import type { Dict } from "@/i18n";
import { cn, formatPrice } from "@/lib/utils";
import type { OwnerAlert } from "@/lib/pulse";

/** Calm suggestions, shown after anything urgent. */
export type Tip = { kind: "noPhoto"; count: number } | { kind: "notOrdered"; count: number; names: string[] } | { kind: "askNumber" } | { kind: "noWaiter" };

type Line = { title: string; text: string; cta: string; href: string; icon: LucideIcon; tone: "now" | "soon" | "tip" };

/** Minutes as "48 min" or "2h 40m". */
export const minutesText = (mins: number, tt: Dict["time"]) => tt.short(Math.floor(mins / 60), mins % 60);

function describe(a: OwnerAlert | Tip, t: Dict, price: (n: number) => string): Line {
  const p = t.panel;
  switch (a.kind) {
    case "newOrder":
      return { title: p.newOrder(a.table, a.mins), text: p.newOrderText, cta: t.dash.live.openTable, href: `/waiter/tables/${a.tableId}`, icon: BellRing, tone: a.tone };
    case "call":
      return { title: p.call[a.type](a.table, a.mins), text: p.callText, cta: t.dash.live.openTable, href: `/waiter/tables/${a.tableId}`, icon: BellRing, tone: a.tone };
    case "longTable":
      return {
        title: p.longTable(a.table, minutesText(a.mins, t.time)),
        text: p.longTableText(price(Math.round(a.amount))),
        cta: t.dash.live.openTable,
        href: `/waiter/tables/${a.tableId}`,
        icon: Clock,
        tone: a.tone,
      };
    case "badRating":
      return {
        title: a.count === 1 ? p.badRating(a.table) : p.badRatings(a.count),
        text: a.comments.length > 0 ? a.comments.map((c) => `“${c}”`).join(" ") : p.noComment,
        cta: p.seeReviews,
        href: "/dashboard/reviews?rating=1",
        icon: Frown,
        tone: a.tone,
      };
    case "cancelled":
      return { title: p.cancelled(a.count, price(Math.round(a.amount))), text: p.cancelledText(a.usual), cta: p.seeCancelled, href: "/dashboard/bills?show=cancelled", icon: CircleSlash, tone: a.tone };
    case "waFailed":
      return { title: p.waFailed(a.count), text: p.waFailedText, cta: p.seeBills, href: "/dashboard/bills", icon: MessageCircle, tone: a.tone };
    case "soldOut":
      return { title: p.soldOut(a.count), text: a.names.join(", ") + (a.count > a.names.length ? "…" : ""), cta: p.switchOn, href: "/dashboard/menu?show=off", icon: Utensils, tone: a.tone };
    case "noPhoto":
      return { title: p.noPhoto(a.count), text: p.noPhotoText, cta: p.addPhotos, href: "/dashboard/menu?show=nophoto", icon: Camera, tone: "tip" };
    case "notOrdered":
      return { title: p.notOrdered(a.count), text: a.names.join(", ") + (a.count > a.names.length ? "…" : ""), cta: p.seeDishes, href: "/dashboard/sales?range=30d#not-ordered", icon: CookingPot, tone: "tip" };
    case "askNumber":
      return { title: p.askNumber, text: p.askNumberText, cta: t.dash.customers.turnOn, href: "/dashboard/settings#whatsapp", icon: Smartphone, tone: "tip" };
    case "noWaiter":
      return { title: p.noWaiter, text: p.noWaiterText, cta: p.addWaiter, href: "/dashboard/staff", icon: UserPlus, tone: "tip" };
  }
}

const ICON_BOX = {
  now: "bg-destructive text-white",
  soon: "bg-destructive-soft text-destructive-strong",
  tip: "bg-muted text-[#55575e]",
};

export function AlertRow({
  alert,
  onDismiss,
  onNavigate,
  compact = false,
  className,
}: {
  alert: OwnerAlert | Tip;
  onDismiss?: () => void;
  onNavigate?: () => void;
  compact?: boolean;
  className?: string;
}) {
  const t = useT();
  const { currency } = usePulse();
  const line = describe(alert, t, (n) => formatPrice(n, currency));
  return (
    <li className={cn("flex gap-3.5 py-4 first:pt-0 last:pb-0", className)}>
      <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-lg", ICON_BOX[line.tone])}>
        <line.icon className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug font-semibold text-foreground">{line.title}</p>
        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{line.text}</p>
        <div className="mt-2.5 flex items-center gap-2">
          <Link href={line.href} onClick={onNavigate} className={cn(buttonVariants({ variant: line.tone === "now" ? "default" : "outline", size: "sm" }), compact && "h-9")}>
            {line.cta}
          </Link>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={`${t.panel.notNow}: ${line.title}`}
              className="inline-flex size-10 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/35"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
