"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, StickyNote } from "lucide-react";
import { minutesText } from "@/components/dashboard/alerts";
import { LiveStrip } from "@/components/dashboard/HomeLive";
import { EmptyState, PageHeader, SectionTitle } from "@/components/dashboard/PageHeader";
import { usePulse } from "@/components/dashboard/PulseProvider";
import { Chip } from "@/components/ui/chip";
import { Notice } from "@/components/ui/notice";
import { VegMark } from "@/components/ui/veg-mark";
import { REQUEST_ICON, STATE_TONE } from "@/components/waiter/labels";
import { TableTile } from "@/components/waiter/TableTile";
import { useLang, useT } from "@/i18n/client";
import { formatTime } from "@/lib/dates";
import { usePoll } from "@/lib/use-poll";
import { cn, formatPrice } from "@/lib/utils";
import type { LiveTable } from "@/lib/board";

type Live = { tables: LiveTable[] };

/** The whole floor this minute: every table as a tile, then a ticket for each one that's eating. */
export function LiveOrders() {
  const { data, error, fetchedAt } = usePoll<Live>("/api/dashboard/live");
  const t = useT();
  const { lang } = useLang();
  const { pulse, currency } = usePulse();
  const lv = t.dash.live;
  const price = (n: number) => formatPrice(n, currency);
  const mins = (iso: string, now: number) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

  // New orders and calls first, then whoever has been sitting longest
  const waiting = (x: LiveTable) => x.orders.some((o) => o.isNew) || x.requests.some((r) => r.status === "OPEN");
  const tables = [...(data?.tables ?? [])].sort((a, b) => Number(waiting(b)) - Number(waiting(a)) || a.since.localeCompare(b.since));

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader title={lv.title} />
      {error && <Notice tone="info">{error}</Notice>}
      <LiveStrip link={false} />

      {pulse.floor.length > 0 && (
        <section className="space-y-4">
          <SectionTitle title={t.waiter.allTables} />
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
            {pulse.floor.map((x) => (
              <li key={x.id}>
                <TableTile table={x} now={new Date(pulse.at).getTime()} currency={currency} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {!data ? (
        <div aria-label={t.common.loading} role="status" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <span key={i} className="skeleton h-64 rounded-[22px]" />
          ))}
        </div>
      ) : tables.length === 0 ? (
        <EmptyState icon={ClipboardList} title={lv.none} />
      ) : (
        <div className="gap-4 md:columns-2 xl:columns-3">
          {tables.map((x) => {
            const state = pulse.floor.find((f) => f.id === x.tableId)?.state;
            return (
              // A kitchen ticket
              <article key={x.tableId} className="mb-4 break-inside-avoid drop-shadow-[0_16px_18px_rgb(20_23_43/0.14)]">
                <div className="torn rounded-t-[22px] bg-card pb-6">
                  <header className="flex items-start justify-between gap-3 px-4 pt-4 md:px-5 md:pt-5">
                    <div className="min-w-0">
                      <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.02em] text-foreground">{t.common.table(x.tableNumber)}</h2>
                      <p className="num mt-1 text-sm text-muted-foreground">
                        {formatTime(new Date(x.since), lang)} · {minutesText(mins(x.since, fetchedAt), t.time)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <p className="num text-xl font-semibold text-foreground">{price(x.total)}</p>
                      {state && state !== "FREE" && <Chip tone={STATE_TONE[state]}>{t.waiter.state[state]}</Chip>}
                    </div>
                  </header>

                  {x.requests.length > 0 && (
                    <ul className="mt-3 space-y-1.5 px-4 md:px-5">
                      {x.requests.map((r) => {
                        const Icon = REQUEST_ICON[r.type];
                        const open = r.status === "OPEN";
                        return (
                          <li key={r.id} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-semibold", open ? "bg-destructive-soft text-destructive-strong" : "bg-muted text-[#55575e]")}>
                            <Icon className="size-4 shrink-0" />
                            <span className="min-w-0 flex-1">{open ? t.waiter.request[r.type] : `${t.waiter.request[r.type]} · ${lv.waiterComing}`}</span>
                            <span className="num text-sm font-medium">{minutesText(mins(r.createdAt, fetchedAt), t.time)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {x.orders.map((o) => (
                    <div key={o.id} className={cn("mt-4 border-t border-dashed border-input px-4 pt-3.5 md:px-5", o.isNew && "-mb-1 bg-marigold-soft pb-3.5")}>
                      <p className="flex items-center gap-2 text-sm">
                        <span className="num font-medium text-[#55575e]">{formatTime(new Date(o.createdAt), lang)}</span>
                        {o.isNew ? (
                          <Chip tone="navy">{lv.isNew}</Chip>
                        ) : (
                          <span className={cn("font-medium", o.status === "SERVED" ? "text-success" : "text-warning")}>{t.waiter.orderStatus[o.status] ?? o.status}</span>
                        )}
                        <span className="num ml-auto text-foreground">{price(o.total)}</span>
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {o.items.map((i, n) => (
                          <li key={n} className="text-[15px] text-foreground">
                            <span className="flex items-start gap-2.5">
                              <span className="num w-7 shrink-0 text-right font-semibold">{i.quantity}×</span>
                              <VegMark isVeg={i.isVeg} className="mt-[3px]" />
                              <span className="min-w-0">{i.name}</span>
                            </span>
                            {i.note && (
                              <span className="ml-[38px] flex items-start gap-1.5 text-sm font-medium text-warning">
                                <StickyNote aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {i.note}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {o.notes && (
                        <p className="mt-2 flex items-start gap-1.5 text-sm font-medium text-warning">
                          <StickyNote aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {o.notes}
                        </p>
                      )}
                    </div>
                  ))}

                  <div className="mt-3 px-4 md:px-5">
                    <Link
                      href={`/waiter/tables/${x.tableId}`}
                      className="inline-flex min-h-10 items-center gap-1 rounded-md text-[15px] font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/35"
                    >
                      {lv.openTable} <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
