"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useT } from "@/i18n/client";
import { Notice } from "@/components/ui/notice";

type Table = any;

interface TableFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: Table;
}

export function TableForm({ isOpen, onClose, onSuccess, initialData }: TableFormProps) {
  const t = useT();
  const tb = t.dash.tables;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!initialData;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const data = {
      tableNumber: formData.get("tableNumber"),
      label: formData.get("label"),
      capacity: formData.get("capacity"),
    };

    try {
      const url = isEditing ? `/api/tables/${initialData.id}` : "/api/tables";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || t.common.error);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? tb.editTitle : tb.addTitle}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error && <Notice>{error}</Notice>}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tableNumber">{tb.number}</Label>
              <Input
                id="tableNumber"
                name="tableNumber"
                defaultValue={initialData?.tableNumber}
                placeholder="5"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capacity">{tb.seats}</Label>
              <Input
                id="capacity"
                name="capacity"
                type="number"
                inputMode="numeric"
                min="1"
                defaultValue={initialData?.capacity || 4}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="label">
              {tb.note} <span className="font-normal text-muted-foreground">({t.common.optional})</span>
            </Label>
            <Input
              id="label"
              name="label"
              defaultValue={initialData?.label || ""}
              placeholder={tb.notePlaceholder}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
