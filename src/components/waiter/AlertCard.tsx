"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Footprints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, errorText } from "@/lib/utils";
import type { BoardAlert } from "@/lib/board";
import { useT } from "@/i18n/client";
import { REQUEST_ICON } from "./labels";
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

  const update = async (status: "ACKNOWLEDGED" | "DONE") => {
    setBusy(true);
    setError(null);
    try {
      await send(`/api/waiter/requests/${alert.id}`, { status });
      onChange();
    } catch (err) {
      setError(errorText(err, t.common.error));
    } finally {
      setBusy(false);
    }
  };

  const markSeen = async () => {
    setBusy(true);
    setError(null);
    try {
      await send(`/api/waiter/orders/${alert.id}`, { action: "seen" });
      onChange();
    } catch (err) {
      setError(errorText(err, t.common.error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border-2 bg-card p-4",
        alert.kind === "ORDER" ? "border-primary" : coming ? "border-border" : "border-destructive"
      )}
    >
      <div className="flex items-start gap-3">
        <span className="text-3xl leading-none" aria-hidden>
          {REQUEST_ICON[alert.type]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-foreground">
            {showTable && <>{t.common.table(alert.tableNumber)} · </>}
            {t.waiter.request[alert.type]}
            {alert.kind === "ORDER" && alert.itemCount ? ` · ${t.common.items(alert.itemCount)}` : ""}
          </p>
          <p className="text-[15px] text-muted-foreground">
            {minutesAgo(alert.createdAt, now, t.time)}
            {coming && <span className="font-semibold text-success"> · {t.waiter.youSaidComing}</span>}
          </p>
        </div>
      </div>

      {/* Already in the kitchen: show what was ordered so the waiter can pass it on */}
      {alert.items && alert.items.length > 0 && (
        <ul className="mt-3 space-y-1 rounded-xl bg-muted/60 px-3 py-2.5">
          {alert.items.map((i, idx) => (
            <li key={idx} className="text-base">
              <span className="font-bold tabular-nums">{i.quantity} ×</span> {i.name}
              {i.note && <span className="block pl-6 text-[15px] font-semibold text-warning">📝 {i.note}</span>}
            </li>
          ))}
        </ul>
      )}

      {error && <p className="mt-2 text-[15px] font-medium text-destructive">{error}</p>}

      <div className="mt-3 flex gap-2">
        {alert.kind === "ORDER" ? (
          <>
            <Button className="flex-[2]" disabled={busy} onClick={markSeen}>
              <Check />
              {t.waiter.gotIt}
            </Button>
            {showTable && (
              <Link
                href={`/waiter/tables/${alert.tableId}`}
                className="inline-flex h-12 flex-1 items-center justify-center gap-1 rounded-full border border-border bg-card text-base font-semibold text-foreground"
              >
                {t.waiter.openTable} <ChevronRight className="size-5" />
              </Link>
            )}
          </>
        ) : (
          <>
            {!coming && (
              <Button className="flex-1" disabled={busy} onClick={() => update("ACKNOWLEDGED")}>
                <Footprints />
                {t.waiter.coming}
              </Button>
            )}
            <Button variant={coming ? "success" : "outline"} className="flex-1" disabled={busy} onClick={() => update("DONE")}>
              <Check />
              {t.waiter.done}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
