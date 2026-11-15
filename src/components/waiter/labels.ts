import type { TableState } from "@/lib/board";

// Words come from the language files (t.waiter.request / t.waiter.state); these are the icons and colours
export const REQUEST_ICON = { CALL_WAITER: "🙋", WATER: "💧", BILL: "🧾", NEW_ORDER: "🛎️" } as const;

export const TABLE_STATE_STYLE: Record<TableState, { tile: string; dot: string }> = {
  HELP: { tile: "border-destructive bg-destructive-soft", dot: "bg-destructive" },
  NEW_ORDER: { tile: "border-primary bg-primary-soft", dot: "bg-primary" },
  BILL: { tile: "border-success bg-success-soft", dot: "bg-success" },
  EATING: { tile: "border-[#74c0fc] bg-[#e7f5ff]", dot: "bg-[#1c7ed6]" },
  FREE: { tile: "border-border bg-card", dot: "bg-[#ced4da]" },
};
