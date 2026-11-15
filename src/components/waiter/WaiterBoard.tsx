"use client";

import Link from "next/link";
import { WifiOff, LayoutGrid } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import { WaiterHeader, type WaiterHeaderInfo } from "./WaiterHeader";
import { SoundBanner } from "./SoundBanner";
import { AlertCard } from "./AlertCard";
import { TABLE_STATE_STYLE } from "./labels";
import { useBoard, duration } from "./use-waiter-data";
import { useT } from "@/i18n/client";

export function WaiterBoard({ header, currency }: { header: WaiterHeaderInfo; currency: string }) {
  const { data, error, fetchedAt, refresh } = useBoard();
  const t = useT();

  return (
    <div className="min-h-dvh bg-background">
      <WaiterHeader {...header} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-4 pb-10">
        <SoundBanner />

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-warning-soft px-4 py-3 text-[15px] font-medium text-warning">
            <WifiOff className="size-4 shrink-0" />
            {error}
          </div>
        )}

        {!data ? (
          <p className="py-16 text-center text-base text-muted-foreground">{t.common.loading}</p>
        ) : (
          <>
            {data.alerts.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-foreground">
                  {t.waiter.needsYou} <span className="text-primary">({data.alerts.length})</span>
                </h2>
                {data.alerts.map((a) => (
                  <AlertCard key={a.key} alert={a} now={fetchedAt} onChange={refresh} />
                ))}
              </section>
            )}

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">{t.waiter.allTables}</h2>
              {data.tables.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-border bg-card px-6 py-10 text-center">
                  <LayoutGrid className="mb-3 size-8 text-muted-foreground" />
                  <p className="text-base font-semibold text-foreground">{t.waiter.noTables}</p>
                  <p className="text-[15px] text-muted-foreground">{t.waiter.noTablesHint}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {data.tables.map((table) => {
                    const s = TABLE_STATE_STYLE[table.state];
                    return (
                      <Link
                        key={table.id}
                        href={`/waiter/tables/${table.id}`}
                        className={cn("flex min-h-28 flex-col justify-between rounded-2xl border-2 p-3.5", s.tile)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-3xl font-bold tabular-nums text-foreground">{table.tableNumber}</span>
                          <span className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                            <span className={cn("size-2.5 rounded-full", s.dot, table.state === "HELP" && "animate-pulse")} />
                            {t.waiter.state[table.state]}
                          </span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {table.state === "FREE" ? (
                            <>{t.common.seats(table.capacity)}{table.label ? ` · ${table.label}` : ""}</>
                          ) : (
                            <>
                              {table.itemCount > 0 && (
                                <span className="font-semibold tabular-nums text-foreground">
                                  {formatPrice(table.runningTotal, currency)} · {t.common.items(table.itemCount)}
                                </span>
                              )}
                              {table.since && <span className="block">{t.waiter.since(duration(table.since, fetchedAt, t.time))}</span>}
                            </>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
