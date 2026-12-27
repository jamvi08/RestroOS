"use client";

import { useRef, useState } from "react";
import { ChevronDown, ImagePlus, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fieldStyles, Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { Textarea } from "@/components/ui/textarea";
import type { MenuCategory, MenuDish } from "@/components/menu/MenuBoard";
import { useT } from "@/i18n/client";
import { send } from "@/lib/send";
import { cn, errorText } from "@/lib/utils";

const NEW = "new";

/** Add or change one dish. A new category can be typed in right here. */
export function MenuForm({
  dish,
  startCategory,
  categories,
  currency,
  onClose,
  onSaved,
}: {
  dish: MenuDish | null;
  startCategory?: string;
  categories: MenuCategory[];
  currency: string;
  onClose: () => void;
  onSaved: (id: string, isAvailable: boolean) => void;
}) {
  const t = useT();
  const d = t.dash.dish;
  const { confirm, confirmDialog } = useConfirm();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(dish?.imageUrl ?? "");
  const [category, setCategory] = useState(dish?.categoryId ?? startCategory ?? (categories.length === 0 ? NEW : categories.length === 1 ? categories[0].id : ""));
  const [error, setError] = useState<string | null>(null);
  // A category made on a first try that then failed on something else: don't make it twice
  const madeCategory = useRef<{ name: string; id: string } | null>(null);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error(d.uploadFailed);
      setImageUrl((await res.json()).url);
    } catch (err) {
      setError(errorText(err, d.uploadFailed));
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      let categoryId = category;
      if (category === NEW) {
        const name = String(form.get("newCategory")).trim();
        if (madeCategory.current?.name !== name) madeCategory.current = { name, id: (await send<{ id: string }>("/api/categories", { name })).id };
        categoryId = madeCategory.current.id;
      }
      const isAvailable = form.has("isAvailable");
      const saved = await send<{ id: string }>(
        dish ? `/api/menu/${dish.id}` : "/api/menu",
        {
          name: form.get("name"),
          description: form.get("description"),
          price: form.get("price"),
          categoryId,
          imageUrl,
          isAvailable,
          isVeg: form.has("isVeg"),
          isSpicy: form.has("isSpicy"),
          isBestseller: form.has("isBestseller"),
        },
        dish ? "PUT" : "POST"
      );
      onSaved(saved.id, isAvailable);
    } catch (err) {
      setError(errorText(err, t.common.error));
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!dish || !(await confirm({ title: t.dash.menu.deleteConfirm(dish.name), text: t.dash.menu.deleteText, yes: t.common.delete, danger: true }))) return;
    setBusy(true);
    setError(null);
    try {
      await send(`/api/menu/${dish.id}`, undefined, "DELETE");
      onSaved(dish.id, false);
    } catch (err) {
      setError(errorText(err, t.common.error));
      setBusy(false);
    }
  };

  const optional = <span className="font-normal text-muted-foreground">({t.common.optional})</span>;

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{dish ? d.editTitle : d.addTitle}</DialogTitle>
          </DialogHeader>

          <form onSubmit={save} className="flex flex-col gap-5">
            {error && <Notice>{error}</Notice>}

            <div className="flex items-center gap-4 rounded-xl bg-muted p-3">
              <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white text-[#a99f8c]">
                {imageUrl ? <img src={imageUrl} alt="" className="size-full object-cover" /> : <ImagePlus className="size-7" />}
              </span>
              <span className="space-y-2">
                <span className="block text-[15px] font-medium text-foreground">
                  {d.photo} {optional}
                </span>
                <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring/35", uploading && "pointer-events-none opacity-60")}>
                  {uploading ? d.uploading : imageUrl ? d.changePhoto : d.uploadPhoto}
                  <input type="file" accept="image/*" className="sr-only" onChange={upload} disabled={uploading} />
                </label>
              </span>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">{d.name}</Label>
              <Input id="name" name="name" defaultValue={dish?.name} placeholder="Paneer Butter Masala" maxLength={80} required />
            </div>

            <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] gap-3">
              <div className="space-y-2">
                <Label htmlFor="price">{d.price}</Label>
                <div className="relative">
                  <span aria-hidden className="num pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base text-muted-foreground">
                    {currency}
                  </span>
                  <Input id="price" name="price" type="number" inputMode="decimal" step="0.01" min="0" defaultValue={dish?.price} placeholder="220" required className="num pl-9" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">{d.category}</Label>
                <div className="relative">
                  <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} required className={cn(fieldStyles, "h-12 appearance-none truncate pr-10 pl-4")}>
                    <option value="" disabled>
                      {d.choose}
                    </option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value={NEW}>{d.newCategory}</option>
                  </select>
                  <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>
            </div>

            {category === NEW && (
              <div className="space-y-2">
                <Label htmlFor="newCategory">{t.dash.menu.categoryName}</Label>
                <Input id="newCategory" name="newCategory" placeholder={t.dash.menu.categoryExample} maxLength={60} required />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="description">
                {d.description} {optional}
              </Label>
              <Textarea id="description" name="description" defaultValue={dish?.description} maxLength={300} className="resize-none" />
            </div>

            <fieldset className="grid grid-cols-2 gap-2.5">
              {[
                { name: "isVeg", label: t.common.veg, on: dish?.isVeg ?? true },
                { name: "isAvailable", label: t.common.available, on: dish?.isAvailable ?? true },
                { name: "isSpicy", label: t.common.spicy, on: dish?.isSpicy ?? false },
                { name: "isBestseller", label: t.customer.bestseller, on: dish?.isBestseller ?? false },
              ].map((x) => (
                <label
                  key={x.name}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-[1.5px] border-input bg-white px-3.5 text-[15px] font-medium transition-colors has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/35"
                >
                  <input type="checkbox" name={x.name} defaultChecked={x.on} className="size-5 shrink-0 accent-primary outline-none" />
                  {x.label}
                </label>
              ))}
            </fieldset>

            <DialogFooter className={cn(dish && "sm:grid sm:grid-cols-[auto_1fr_1fr] max-sm:grid-cols-[auto_1fr_1fr]")}>
              {dish && (
                <Button type="button" variant="destructive" size="icon" onClick={remove} disabled={busy} aria-label={`${t.common.delete} ${dish.name}`}>
                  <Trash2 />
                </Button>
              )}
              <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={busy || uploading}>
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
