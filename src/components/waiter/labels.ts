import { ClipboardList, GlassWater, Hand, ReceiptIndianRupee, type LucideIcon } from "lucide-react";
import type { ChipTone } from "@/components/ui/chip";
import type { BoardAlert, TableState } from "@/lib/board";

// Words come from the language files (t.waiter.request / t.waiter.state); these are the icons and colours
export const REQUEST_ICON: Record<BoardAlert["type"], LucideIcon> = { CALL_WAITER: Hand, WATER: GlassWater, BILL: ReceiptIndianRupee, NEW_ORDER: ClipboardList };

export const REQUEST_BOX: Record<BoardAlert["type"], string> = {
  CALL_WAITER: "bg-destructive text-white",
  WATER: "bg-destructive text-white",
  BILL: "bg-primary text-white",
  NEW_ORDER: "bg-marigold text-navy",
};

/** The same colour for the same state everywhere: waiter's board, owner's live page. */
export const TABLE_TILE: Record<TableState, string> = {
  HELP: "bg-destructive text-white",
  NEW_ORDER: "bg-marigold text-navy",
  BILL: "bg-primary text-white",
  EATING: "bg-[#245a43] text-white",
  FREE: "border-[1.5px] border-dashed border-input bg-card/60 text-muted-foreground",
};

export const STATE_TONE: Record<TableState, ChipTone> = { HELP: "coral", NEW_ORDER: "marigold", BILL: "indigo", EATING: "green", FREE: "plain" };

/** Minutes a guest can wait before the time turns red. */
export const LATE_AFTER: Record<BoardAlert["type"], number> = { CALL_WAITER: 3, WATER: 3, BILL: 3, NEW_ORDER: 5 };
