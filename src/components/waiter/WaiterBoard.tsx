"use client";

import { CircleCheck, LayoutGrid } from "lucide-react";
import { EmptyState } from "@/components/dashboard/PageHeader";
import { Notice } from "@/components/ui/notice";
import { useT } from "@/i18n/client";
import { AlertCard } from "./AlertCard";
import { SoundBanner } from "./SoundBanner";
import { TableTile } from "./TableTile";
import { useBoard } from "./use-waiter-data";
import { WaiterHeader, type WaiterHeaderInfo } from "./WaiterHeader";

/** The waiter's home: who is waiting, then the whole floor. */
export function WaiterBoard({ header, currency }: { header: WaiterHeaderInfo; currency: string }) {
  const { data, error, fetchedAt, refresh } = useBoard();
  const t = useT();
  const free = data?.tables.filter((x) => x.state === "FREE").length ?? 0;

  return (
    <div className="min-h-dvh">
      <WaiterHeader {...header} waiting={data?.alerts.filter((a) => a.status === "OPEN").length} />

      <main className="mx-auto max-w-5xl space-y-7 px-4 pt-5 pb-32">
        <SoundBanner />
        {error && <Notice tone="info">{error}</Notice>}

        {!data ? (
          <div role="status" aria-label={t.common.loading} className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} className="skeleton h-[100px] rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            {data.alerts.length > 0 ? (
              <section className="space-y-3.5">
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">{t.waiter.needsYou}</h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {data.alerts.map((a) => (
                    <AlertCard key={a.key} alert={a} now={fetchedAt} onChange={refresh} />
                  ))}
                </div>
              </section>
            ) : (
              data.tables.length > 0 && (
                <p className="flex items-center gap-2.5 rounded-xl bg-success-soft px-4 py-3.5 text-base font-medium text-[#17663a]">
                  <CircleCheck aria-hidden className="size-5 shrink-0" /> {t.waiter.nobodyWaiting}
                </p>
              )
            )}

            <section className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">{t.waiter.allTables}</h2>
                {data.tables.length > 0 && <p className="text-[15px] text-[#55575e]">{t.waiter.freeTables(free)}</p>}
              </div>
              {data.tables.length === 0 ? (
                <EmptyState icon={LayoutGrid} title={t.waiter.noTables} description={t.waiter.noTablesHint} />
              ) : (
                <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                  {data.tables.map((table) => (
                    <li key={table.id}>
                      <TableTile table={table} now={fetchedAt} currency={currency} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
