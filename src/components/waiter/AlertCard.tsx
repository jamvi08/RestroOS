"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Footprints, IndianRupee, StickyNote } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { cn, errorText } from "@/lib/utils";
import type { BoardAlert } from "@/lib/board";
import { useT } from "@/i18n/client";
import { LATE_AFTER, REQUEST_BOX, REQUEST_ICON } from "./labels";
import { minutesAgo, send } from "./use-waiter-data";

/** One thing a customer is waiting for, with the buttons to deal with it. */
export function AlertCard({
  alert,
  now,
  onChange,
  showTable = true,
}: {
  alert: Pick<BoardAlert, "id" | "kind" | "type" | "status" | "createdAt" | "tableId" | "tableNumber" | "itemCount" | "items">;
  now: number;
  onChange: () => void;
  showTable?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const coming = alert.status === "ACKNOWLEDGED";
  const Icon = REQUEST_ICON[alert.type];
  const late = !coming && (now - new Date(alert.createdAt).getTime()) / 60000 >= LATE_AFTER[alert.type];
  const ago = minutesAgo(alert.createdAt, now, t.time);
  const what = `${t.waiter.request[alert.type]}${alert.kind === "ORDER" && alert.itemCount ? ` · ${t.common.items(alert.itemCount)}` : ""}`;

  const run = async (url: string, body: unknown) => {
    setBusy(true);
    setError(null);
    try {
      await send(url, body);
      onChange();
    } catch (err) {
      setError(errorText(err, t.common.error));
    } finally {
      setBusy(false);
    }
  };
  const update = (status: "ACKNOWLEDGED" | "DONE") => run(`/api/waiter/requests/${alert.id}`, { status });
  const markSeen = () => run(`/api/waiter/orders/${alert.id}`, { action: "seen" });

  const head = (
    <>
      <span aria-hidden className={cn("inline-flex size-[52px] shrink-0 items-center justify-center rounded-lg", coming ? "bg-muted text-[#55575e]" : REQUEST_BOX[alert.type])}>
        <Icon className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="text-xl leading-tight font-semibold tracking-[-0.02em] text-foreground">{showTable ? t.common.table(alert.tableNumber) : what}</span>
          {late ? <Chip tone="red">{ago}</Chip> : <span className="pt-0.5 text-sm whitespace-nowrap text-muted-foreground">{ago}</span>}
        </span>
        {showTable && <span className="mt-0.5 block text-base text-[#55575e]">{what}</span>}
        {coming && <span className="mt-0.5 block text-[15px] font-medium text-success">{t.waiter.youSaidComing}</span>}
      </span>
    </>
  );

  return (
    <article className="flex flex-col rounded-[22px] border border-white/70 bg-card p-4 shadow-panel">
      {showTable ? (
        <Link href={`/waiter/tables/${alert.tableId}`} className="flex items-start gap-3.5 rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-ring/35">
          {head}
        </Link>
      ) : (
        <div className="flex items-start gap-3.5">{head}</div>
      )}

      {/* Already in the kitchen: show what was ordered so the waiter can pass it on */}
      {alert.items && alert.items.length > 0 && (
        <ul className="mt-3.5 space-y-1.5 rounded-lg bg-marigold-soft/60 px-3.5 py-3">
          {alert.items.map((i, idx) => (
            <li key={idx} className="flex gap-2.5 text-base text-foreground">
              <span className="num w-7 shrink-0 text-right font-semibold">{i.quantity}×</span>
              <span className="min-w-0">
                {i.name}
                {i.note && (
                  <span className="flex items-start gap-1.5 text-[15px] font-semibold text-warning">
                    <StickyNote aria-hidden className="mt-[3px] size-4 shrink-0" /> {i.note}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 text-[15px] font-medium text-destructive-strong">
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2.5 pt-4">
        {alert.kind === "ORDER" ? (
          <>
            <Button className="flex-1 px-3" disabled={busy} onClick={markSeen}>
              <Check /> {t.waiter.gotIt}
            </Button>
            {showTable && (
              <Link href={`/waiter/tables/${alert.tableId}`} className={cn(buttonVariants({ variant: "outline" }), "flex-1 px-3")}>
                {t.waiter.openTable} <ArrowRight />
              </Link>
            )}
          </>
        ) : (
          <>
            {!coming && (
              <Button className="flex-1 px-3" disabled={busy} onClick={() => update("ACKNOWLEDGED")}>
                <Footprints /> {t.waiter.coming}
              </Button>
            )}
            {alert.type === "BILL" && showTable ? (
              // Paying closes the request by itself, so go straight there
              <Link href={`/waiter/tables/${alert.tableId}?pay=1`} className={cn(buttonVariants({ variant: coming ? "default" : "outline" }), "flex-1 px-3")}>
                <IndianRupee /> {t.waiter.takePayment}
              </Link>
            ) : (
              <Button variant={coming ? "success" : "outline"} className="flex-1 px-3" disabled={busy} onClick={() => update("DONE")}>
                <Check /> {t.waiter.done}
              </Button>
            )}
          </>
        )}
      </div>
    </article>
  );
}
