"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, PartyPopper } from "lucide-react";
import { AlertRow, minutesText, type Tip } from "@/components/dashboard/alerts";
import { Panel, TH } from "@/components/dashboard/PageHeader";
import { usePulse } from "@/components/dashboard/PulseProvider";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { STATE_TONE } from "@/components/waiter/labels";
import { useT } from "@/i18n/client";
import { istHour, istMinute } from "@/lib/dates";
import type { BoardTable, TableState } from "@/lib/board";
import { usualByNow } from "@/lib/usual";
import { cn, formatPrice } from "@/lib/utils";

const minsSince = (iso: string, at: string) => Math.max(0, Math.floor((new Date(at).getTime() - new Date(iso).getTime()) / 60000));

const URGENCY: Record<TableState, number> = { HELP: 0, NEW_ORDER: 1, BILL: 2, EATING: 3, FREE: 4 };

/** Dark strip with the five things that change by the minute. */
export function LiveStrip({ link = true }: { link?: boolean }) {
  const t = useT();
  const h = t.dash.home;
  const { pulse, offline, currency } = usePulse();
  const busy = pulse.floor.filter((x) => x.state !== "FREE");
  const longest = busy.filter((x) => x.since && x.runningTotal > 0).sort((a, b) => a.since!.localeCompare(b.since!))[0];
  const longestMins = longest ? minsSince(longest.since!, pulse.at) : 0;
  const orderMins = pulse.newOrders.oldest ? minsSince(pulse.newOrders.oldest, pulse.at) : 0;
  const callMins = pulse.calls.oldest ? minsSince(pulse.calls.oldest, pulse.at) : 0;

  const items = [
    { label: h.tablesBusy, value: `${busy.length}/${pulse.floor.length}`, sub: h.free(pulse.floor.length - busy.length), dot: busy.length > 0 ? "bg-go" : "bg-white/30" },
    { label: h.onTables, value: formatPrice(Math.round(pulse.onTables), currency), sub: h.notPaid, dot: pulse.onTables > 0 ? "bg-go" : "bg-white/30" },
    {
      label: h.newOrders,
      value: String(pulse.newOrders.count),
      sub: pulse.newOrders.count > 0 ? h.oldest(orderMins) : h.allSeen,
      dot: pulse.newOrders.count === 0 ? "bg-white/30" : orderMins >= 5 ? "bg-alert" : "bg-marigold",
    },
    {
      label: h.calls,
      value: String(pulse.calls.count),
      sub: pulse.calls.count > 0 ? h.oldest(callMins) : h.nobody,
      dot: pulse.calls.count === 0 ? "bg-white/30" : callMins >= 3 ? "bg-alert" : "bg-marigold",
    },
    {
      label: h.longest,
      value: longest ? minutesText(longestMins, t.time) : "–",
      sub: longest ? t.common.table(longest.tableNumber) : h.nobody,
      dot: longestMins >= 150 ? "bg-alert" : longest ? "bg-go" : "bg-white/30",
    },
  ];

  const box = "group grid grid-cols-2 gap-x-3 gap-y-4 rounded-[22px] bg-navy p-5 text-white shadow-float outline-none focus-visible:ring-4 focus-visible:ring-ring/40 md:flex md:items-center md:gap-0 md:rounded-xl md:px-6 md:py-4";
  const body = (
    <>
      <span className="col-span-2 flex items-center gap-2.5 text-[15px] font-medium md:mr-2 md:border-r md:border-white/12 md:py-1.5 md:pr-3 xl:mr-5 xl:pr-5">
        <span className="relative inline-flex size-2.5">
          <span className={cn("absolute inset-0 rounded-full", offline ? "bg-alert" : "bg-go [animation:ping-soft_2.4s_ease-out_infinite]")} />
          <span className={cn("size-2.5 rounded-full", offline ? "bg-alert" : "bg-go")} />
        </span>
        {/* Between phone and computer the five numbers need the room; the dot still tells */}
        <span className={cn(!offline && "md:max-xl:sr-only")}>{offline ? t.panel.offline : t.panel.live}</span>
        {link && <ChevronRight className="ml-auto size-4 text-white/60 md:hidden" />}
      </span>
      {items.map((x, i) => (
        <span key={x.label} className={cn("flex min-w-0 gap-2.5 md:flex-1 md:px-1 xl:px-2", i === 4 && "max-md:col-span-2")}>
          <span aria-hidden className={cn("mt-[7px] size-2 shrink-0 rounded-full", x.dot)} />
          <span className="min-w-0">
            <span className="block truncate text-[13px] text-[#b4b6c6]">{x.label}</span>
            <span className="block truncate text-[17px] leading-snug font-semibold tracking-[-0.02em]">{x.value}</span>
            <span className="block truncate text-[13px] text-[#b4b6c6]">{x.sub}</span>
          </span>
        </span>
      ))}
    </>
  );
  return link ? (
    <Link href="/dashboard/orders" className={box}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

/** "Usually ₹12,300 by now", from the last four weeks on this weekday. */
export function UsualByNow({ fallback }: { fallback: string }) {
  const t = useT();
  const { pulse, usual, currency } = usePulse();
  if (!usual) return <>{fallback}</>;
  const at = new Date(pulse.at);
  return <>{t.dash.home.usualNow(formatPrice(Math.round(usualByNow(usual, istHour(at), istMinute(at))), currency))}</>;
}

/** Every busy table, most urgent first. */
export function FloorNow() {
  const t = useT();
  const h = t.dash.home;
  const { pulse, currency } = usePulse();
  const busy = pulse.floor
    .filter((x) => x.state !== "FREE")
    .sort((a, b) => URGENCY[a.state] - URGENCY[b.state] || (a.since ?? "").localeCompare(b.since ?? ""));
  const urgent = (x: BoardTable) => x.state === "HELP" || x.state === "NEW_ORDER";

  return (
    <Panel
      title={h.floor}
      sub={h.floorSub(busy.length, pulse.floor.length)}
      action={
        <Link href="/dashboard/orders" className="inline-flex min-h-8 items-center gap-1 text-[15px] font-medium text-primary hover:underline">
          {t.nav.live} <ArrowRight className="size-4" />
        </Link>
      }
    >
      {busy.length === 0 ? (
        <p className="py-4 text-[15px] text-muted-foreground">{h.floorEmpty}</p>
      ) : (
        <table className="w-full border-separate border-spacing-y-1 text-[15px]">
          <thead>
            <tr>
              <TH className="max-[379px]:px-1.5 first:pl-2.5 sm:first:pl-3">{h.colTable}</TH>
              <TH className="max-[379px]:px-1.5">{h.colNow}</TH>
              <TH className="text-right max-[379px]:px-1.5">{h.colTime}</TH>
              <TH className="hidden text-right sm:table-cell">{h.colItems}</TH>
              <TH className="text-right last:pr-2.5 sm:last:pr-3">{h.colBill}</TH>
            </tr>
          </thead>
          <tbody>
            {busy.slice(0, 8).map((x) => {
              const cell = cn("p-0", urgent(x) && "bg-[#fbe4e2]");
              const inner = "flex min-h-11 items-center px-1.5 min-[380px]:px-2.5 sm:px-3";
              return (
                <tr key={x.id} className="group/row">
                  <td className={cn(cell, "rounded-l-[13px]")}>
                    <Link href={`/waiter/tables/${x.id}`} className={cn(inner, "rounded-[13px] font-semibold text-foreground outline-none group-hover/row:text-primary focus-visible:ring-3 focus-visible:ring-ring/35")}>
                      {x.tableNumber}
                      <span className="sr-only">{t.dash.live.openTable}</span>
                    </Link>
                  </td>
                  <td className={cell}>
                    <span className={inner}>
                      <Chip tone={STATE_TONE[x.state]} className="max-[359px]:shrink max-[359px]:whitespace-normal">{t.waiter.state[x.state]}</Chip>
                    </span>
                  </td>
                  <td className={cell}>
                    <span className={cn(inner, "num justify-end whitespace-nowrap", x.since && minsSince(x.since, pulse.at) >= 150 ? "font-semibold text-destructive-strong" : "text-[#55575e]")}>
                      {x.since ? minutesText(minsSince(x.since, pulse.at), t.time) : "–"}
                    </span>
                  </td>
                  <td className={cn(cell, "hidden sm:table-cell")}>
                    <span className={cn(inner, "num justify-end text-[#55575e]")}>{x.itemCount}</span>
                  </td>
                  <td className={cn(cell, "rounded-r-[13px]")}>
                    <span className={cn(inner, "num justify-end font-semibold text-foreground")}>{formatPrice(Math.round(x.runningTotal), currency)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

const TIPS_COOKIE = "tips_off";
const TIPS_DAYS = 14;
const ON_PHONE = 2;

/** Keeps a suggestion away for a while, on this browser. The server reads the cookie. */
const rememberDismissed = (kind: string) => {
  const before = document.cookie.match(/(?:^|; )tips_off=([^;]*)/)?.[1] ?? "";
  document.cookie = `${TIPS_COOKIE}=${[...before.split(".").filter(Boolean), kind].join(".")}; path=/dashboard; max-age=${TIPS_DAYS * 86400}; samesite=lax`;
};

/** What the owner should look at: urgent things first, then calm suggestions they can put away. */
export function NeedsYou({ tips }: { tips: Tip[] }) {
  const t = useT();
  const { pulse } = usePulse();
  const [hidden, setHidden] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);
  const shown = tips.filter((x) => !hidden.includes(x.kind));
  const count = pulse.alerts.length;
  const total = count + shown.length;
  // On a phone or tablet this sits above the numbers, so it starts short
  const fold = (i: number) => (!showAll && i >= ON_PHONE ? "max-xl:hidden" : undefined);

  const dismiss = (kind: string) => {
    setHidden((now) => [...now, kind]);
    rememberDismissed(kind);
  };

  return (
    <Panel title={t.panel.needsYou} action={count > 0 ? <span className="num inline-flex size-7 items-center justify-center rounded-[9px] bg-primary text-sm font-semibold text-white">{count}</span> : undefined}>
      {count === 0 && (
        <p className={cn("flex items-center gap-3 text-[15px] text-foreground", shown.length > 0 && "border-b border-border pb-4")}>
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
            <PartyPopper className="size-[18px]" />
          </span>
          {t.panel.allGood}
        </p>
      )}
      <ul className={cn("divide-y divide-border", count === 0 && shown.length > 0 && "pt-4")}>
        {pulse.alerts.map((a, i) => (
          <AlertRow key={a.id} alert={a} className={fold(i)} />
        ))}
        {shown.map((x, i) => (
          <AlertRow key={x.kind} alert={x} onDismiss={() => dismiss(x.kind)} className={fold(count + i)} />
        ))}
      </ul>
      {!showAll && total > ON_PHONE && (
        <Button variant="secondary" size="sm" onClick={() => setShowAll(true)} className="mt-4 w-full xl:hidden">
          {t.panel.showAll(total)}
        </Button>
      )}
    </Panel>
  );
}
