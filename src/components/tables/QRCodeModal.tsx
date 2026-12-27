"use client";

import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Printer, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import type { OwnerTable } from "@/components/tables/TablesBoard";
import { downloadSticker, printStickers } from "@/components/tables/stickers";
import { useT } from "@/i18n/client";
import { send } from "@/lib/send";
import { errorText } from "@/lib/utils";

/** One table's QR sticker: print it, download it, or replace a lost one. */
export function QRCodeModal({
  table,
  url,
  restaurantName,
  onClose,
  onNewCode,
}: {
  table: OwnerTable;
  url: string;
  restaurantName: string;
  onClose: () => void;
  onNewCode: (token: string) => void;
}) {
  const t = useT();
  const tb = t.dash.tables;
  const { confirm, confirmDialog } = useConfirm();
  const code = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const title = t.common.table(table.tableNumber);
  const sticker = () => ({ title, svg: code.current?.querySelector("svg")?.outerHTML ?? "" });

  const renew = async () => {
    if (!(await confirm({ title: tb.newQrConfirm, text: tb.newQrText, yes: tb.newQr, danger: true }))) return;
    setBusy(true);
    setError(null);
    try {
      const { qrCodeToken } = await send<{ qrCodeToken: string }>(`/api/tables/${table.id}/regenerate-qr`);
      onNewCode(qrCodeToken);
    } catch (err) {
      setError(errorText(err, t.common.error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{tb.qrTitle(table.tableNumber)}</DialogTitle>
          </DialogHeader>
          {error && <Notice>{error}</Notice>}

          <div className="overflow-hidden rounded-2xl border border-border bg-white text-center">
            <p className="truncate bg-navy px-4 py-2.5 text-[15px] font-semibold text-white">{restaurantName}</p>
            <div ref={code} className="mx-auto w-52 pt-4 [&>svg]:h-auto [&>svg]:w-full">
              <QRCodeSVG value={url} level="H" marginSize={1} />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.02em]">{title}</p>
            <p className="mx-auto mt-2 mb-5 w-fit rounded-full bg-marigold px-4 py-1 text-[15px] font-semibold text-navy">{tb.scanToOrder}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button type="button" variant="outline" onClick={() => downloadSticker(sticker(), restaurantName, tb.scanToOrder, `Table-${table.tableNumber}-QR.png`)}>
              <Download /> {tb.download}
            </Button>
            <Button type="button" onClick={() => printStickers([sticker()], restaurantName, tb.scanToOrder)}>
              <Printer /> {tb.print}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">{tb.newQrHint}</p>
            <Button type="button" variant="destructive" size="sm" onClick={renew} disabled={busy}>
              <RefreshCw className={busy ? "animate-spin" : ""} /> {busy ? tb.making : tb.newQr}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}
