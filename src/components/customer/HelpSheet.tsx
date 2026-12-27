"use client";

import { ChevronRight, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { REQUEST_ICON } from "@/components/waiter/labels";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { RequestType, TableStatus } from "./types";

const TYPES: { type: RequestType; box: string }[] = [
  { type: "CALL_WAITER", box: "spice spice-mirchi" },
  { type: "WATER", box: "spice spice-neel" },
  { type: "BILL", box: "spice spice-haldi" },
];

/** Call the waiter, ask for water, ask for the bill: one tap each. */
export function HelpSheet({
  open,
  onOpenChange,
  requests,
  busy,
  error,
  onAsk,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requests: TableStatus["requests"];
  busy: RequestType | null;
  error: string | null;
  onAsk: (type: RequestType) => void;
}) {
  const t = useT().customer;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.helpTitle}</DialogTitle>
        </DialogHeader>
        {error && <Notice>{error}</Notice>}
        <div className="grid gap-2.5">
          {TYPES.map(({ type, box }) => {
            const Icon = REQUEST_ICON[type];
            const pending = requests.find((r) => r.type === type);
            return (
              <button
                key={type}
                type="button"
                disabled={busy !== null}
                onClick={() => onAsk(type)}
                className="flex min-h-[76px] items-center gap-4 rounded-xl border-[1.5px] border-border bg-white p-3 text-left transition-colors outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-ring/25 disabled:opacity-60"
              >
                <span aria-hidden className={cn("inline-flex size-[52px] shrink-0 items-center justify-center rounded-lg", box)}>
                  <Icon className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg leading-snug font-semibold text-foreground">{t[`help_${type}`]}</span>
                  {pending && <span className="block text-[15px] font-medium text-success">{pending.status === "ACKNOWLEDGED" ? t.waiterComing : t.alreadySent}</span>}
                </span>
                {busy === type ? <Loader2 className="mr-1 size-5 shrink-0 animate-spin text-primary" /> : <ChevronRight aria-hidden className="mr-1 size-5 shrink-0 text-muted-foreground" />}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
