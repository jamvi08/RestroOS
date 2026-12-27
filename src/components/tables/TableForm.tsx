"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import type { OwnerTable } from "@/components/tables/TablesBoard";
import { useT } from "@/i18n/client";
import { send } from "@/lib/send";
import { cn, errorText } from "@/lib/utils";

/** Add or change one table. */
export function TableForm({ table, onClose, onSaved }: { table: OwnerTable | null; onClose: () => void; onSaved: () => void }) {
  const t = useT();
  const tb = t.dash.tables;
  const { confirm, confirmDialog } = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      onSaved();
    } catch (err) {
      setError(errorText(err, t.common.error));
      setBusy(false);
    }
  };

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { tableNumber, label, capacity } = Object.fromEntries(new FormData(e.currentTarget));
    return run(() => send(table ? `/api/tables/${table.id}` : "/api/tables", { tableNumber: String(tableNumber).trim(), label, capacity }, table ? "PUT" : "POST"));
  };

  const remove = async () => {
    if (!table || !(await confirm({ title: tb.deleteConfirm(table.tableNumber), text: tb.deleteText, yes: t.common.delete, danger: true }))) return;
    await run(() => send(`/api/tables/${table.id}`, undefined, "DELETE"));
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{table ? tb.editTitle : tb.addTitle}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="flex flex-col gap-5">
            {error && <Notice>{error}</Notice>}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="tableNumber">{tb.number}</Label>
                <Input id="tableNumber" name="tableNumber" defaultValue={table?.tableNumber} placeholder="5" maxLength={12} required autoFocus={!table} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">{tb.seats}</Label>
                <Input id="capacity" name="capacity" type="number" inputMode="numeric" min="1" max="100" defaultValue={table?.capacity ?? 4} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="label">
                {tb.note} <span className="font-normal text-muted-foreground">({t.common.optional})</span>
              </Label>
              <Input id="label" name="label" defaultValue={table?.label} placeholder={tb.notePlaceholder} maxLength={40} />
            </div>
            <DialogFooter className={cn(table && "max-sm:grid-cols-[auto_1fr_1fr] sm:grid sm:grid-cols-[auto_1fr_1fr]")}>
              {table && (
                <Button type="button" variant="destructive" size="icon" onClick={remove} disabled={busy} aria-label={`${t.common.delete} ${t.common.table(table.tableNumber)}`}>
                  <Trash2 />
                </Button>
              )}
              <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? t.common.saving : t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}
