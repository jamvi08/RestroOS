"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";
import type { BoardTable } from "@/lib/board";
import { cn, formatPrice } from "@/lib/utils";
import { TABLE_TILE } from "./labels";

/** One table on the floor plan: number, what's going on, how long, how much. */
export function TableTile({ table: x, now, currency }: { table: BoardTable; now: number; currency: string }) {
  const t = useT();
  const mins = x.since ? Math.max(0, Math.floor((now - new Date(x.since).getTime()) / 60000)) : null;
  return (
    <Link
      href={`/waiter/tables/${x.id}`}
      className={cn(
        "flex h-full min-h-[100px] flex-col justify-between gap-2 rounded-xl p-3 outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-ring/40 active:translate-y-0",
        TABLE_TILE[x.state]
      )}
    >
      <span className="flex flex-wrap items-start justify-between gap-x-1 gap-y-1.5">
        <span className="max-w-full truncate text-[25px] leading-none font-semibold tracking-[-0.03em]">{x.tableNumber}</span>
        {mins !== null && <span className="num text-[13px] leading-none whitespace-nowrap">{t.time.short(Math.floor(mins / 60), mins % 60)}</span>}
      </span>
      <span>
        <span className="block text-sm leading-tight font-medium">{t.waiter.state[x.state]}</span>
        {x.state === "FREE" ? (
          <span className="block truncate text-[13px]">{t.common.seats(x.capacity)}</span>
        ) : (
          x.runningTotal > 0 && <span className="num mt-0.5 block truncate text-[15px] font-semibold">{formatPrice(Math.round(x.runningTotal), currency)}</span>
        )}
      </span>
    </Link>
  );
}
