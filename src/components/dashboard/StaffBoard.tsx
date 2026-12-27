"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Pencil, Trash2, UserPlus, Users } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { PhoneInput } from "@/components/ui/phone-input";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/i18n/client";
import { send } from "@/lib/send";
import { cn, errorText, formatPrice } from "@/lib/utils";

type Role = "WAITER" | "MANAGER" | "ADMIN" | "SUPERADMIN";
export type StaffMember = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: Role;
  isActive: boolean;
  today: { bills: number; total: number };
  month: { bills: number; total: number };
  /** "8:45 pm" today, "Tue 21 Oct" before that */
  lastBill: string | null;
};

const ROLE_TONE: Record<Role, ChipTone> = { ADMIN: "navy", SUPERADMIN: "navy", MANAGER: "indigo", WAITER: "plain" };
const AVATAR = ["bg-[#33439c] text-white", "bg-[#f3bb39] text-navy", "bg-[#245a43] text-white", "bg-[#652856] text-white", "bg-[#a92b1d] text-white", "bg-[#744520] text-white"];

export function StaffBoard({ staff, me, currency }: { staff: StaffMember[]; me: string; currency: string }) {
  const t = useT();
  const st = t.dash.staff;
  const router = useRouter();
  const [editing, setEditing] = useState<StaffMember | "new" | null>(null);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const isOn = (s: StaffMember) => flipped[s.id] ?? s.isActive;
  const best = Math.max(0, ...staff.map((s) => s.month.total));
  const price = (n: number) => formatPrice(Math.round(n), currency);
  const roleName: Record<Role, string> = { ADMIN: t.auth.roleOwner, SUPERADMIN: t.auth.roleOwner, MANAGER: t.auth.roleManager, WAITER: t.auth.roleWaiter };

  const flip = async (s: StaffMember, on: boolean) => {
    setError(null);
    setFlipped((now) => ({ ...now, [s.id]: on }));
    try {
      await send(`/api/staff/${s.id}`, { isActive: on }, "PUT");
    } catch (err) {
      setFlipped((now) => ({ ...now, [s.id]: !on }));
      setError(errorText(err, t.common.error));
    }
    router.refresh();
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        title={st.title}
        description={staff.length > 0 ? st.summary(staff.length, staff.filter(isOn).length) : undefined}
        actions={
          <Button onClick={() => setEditing("new")}>
            <UserPlus /> {st.addStaff}
          </Button>
        }
      />
      {error && <Notice>{error}</Notice>}

      {staff.length === 0 ? (
        <EmptyState
          icon={Users}
          title={st.noStaff}
          action={
            <Button onClick={() => setEditing("new")}>
              <UserPlus /> {st.firstWaiter}
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
          {staff.map((s, i) => {
            const on = isOn(s);
            return (
              <li key={s.id} className="flex flex-col rounded-[22px] border border-white/70 bg-card p-4 shadow-panel md:p-5">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3.5">
                  <span aria-hidden className={cn("row-span-2 inline-flex size-12 items-center justify-center rounded-lg text-lg font-semibold", on ? AVATAR[i % AVATAR.length] : "bg-[#ddd5c7] text-[#55575e]")}>
                    {[...s.name][0]?.toUpperCase()}
                  </span>
                  <h2 className="text-[17px] leading-snug font-semibold break-words text-foreground">
                    {s.name}
                    {s.id === me && <span className="font-normal text-muted-foreground"> ({st.you})</span>}
                  </h2>
                  <Chip tone={ROLE_TONE[s.role]} className="self-start">
                    {roleName[s.role]}
                  </Chip>
                  {/* Under the role too, so the number is never cut */}
                  <p className="col-span-2 mt-0.5 flex min-w-0 items-center gap-1.5 text-[15px] text-muted-foreground">
                    {s.phone && <MessageCircle aria-hidden className="size-4 shrink-0 text-success" />}
                    <span className={cn("min-w-0 truncate", s.phone && "num")}>{s.phone ? `+91 ${s.phone}` : s.email || st.noPhone}</span>
                  </p>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2" title={st.billsHint}>
                  {[
                    { label: t.dash.ranges.today, v: s.today },
                    { label: t.dash.ranges["30d"], v: s.month },
                  ].map((x) => (
                    <div key={x.label} className="min-w-0 rounded-lg bg-muted px-3 py-2.5">
                      <dt className="text-[13px] text-muted-foreground">{x.label}</dt>
                      <dd className="num mt-0.5 truncate text-base font-semibold text-foreground">{price(x.v.total)}</dd>
                      <dd className="text-[13px] text-[#55575e]">{t.dash.sales.billsN(x.v.bills)}</dd>
                    </div>
                  ))}
                </dl>
                <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-[#ece5d9]">
                  <span className="block h-full rounded-full bg-[#3a4bb0]" style={{ width: `${best > 0 ? (s.month.total / best) * 100 : 0}%` }} />
                </span>
                <p className="mt-2 text-sm text-muted-foreground">{s.lastBill ? st.lastBill(s.lastBill) : st.noBills}</p>

                <div className="mt-auto flex min-h-14 items-end justify-between gap-2 pt-3">
                  {/* Nobody can lock themselves or the owner out from here */}
                  {s.id === me || s.role === "ADMIN" ? (
                    <span className="inline-flex min-h-10 items-center text-sm font-semibold text-success">{st.canLogin}</span>
                  ) : (
                    <Switch checked={on} onChange={(next) => flip(s, next)} label={s.name} onText={st.canLogin} offText={st.blocked} />
                  )}
                  <Button variant="outline" size="icon-sm" aria-label={`${t.common.edit} ${s.name}`} onClick={() => setEditing(s)}>
                    <Pencil />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <StaffForm
          member={editing === "new" ? null : editing}
          canRemove={editing !== "new" && editing.id !== me && editing.role !== "ADMIN"}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function StaffForm({ member, canRemove, onClose, onSaved }: { member: StaffMember | null; canRemove: boolean; onClose: () => void; onSaved: () => void }) {
  const t = useT();
  const st = t.dash.staff;
  const { confirm, confirmDialog } = useConfirm();
  const [phone, setPhone] = useState(member?.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The owner may have signed up with an email and no phone
  const phoneNeeded = !member || !!member.phone;
  const fixedRole = member?.role === "ADMIN" || member?.role === "SUPERADMIN";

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
    if ((phoneNeeded || phone) && phone.length !== 10) return setError(t.err.invalidPhone);
    const form = new FormData(e.currentTarget);
    const body = { name: form.get("name"), ...(phone && { phone }), ...(!fixedRole && { role: form.get("role") }) };
    return run(() => (member ? send(`/api/staff/${member.id}`, body, "PUT") : send("/api/staff", body)));
  };

  const remove = async () => {
    if (!member || !(await confirm({ title: st.removeConfirm(member.name), text: st.removeText, yes: t.common.remove, danger: true }))) return;
    await run(() => send(`/api/staff/${member.id}`, undefined, "DELETE"));
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{member ? st.editTitle : st.addTitle}</DialogTitle>
            <DialogDescription>{st.addHint}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="flex flex-col gap-5">
            {error && <Notice>{error}</Notice>}
            <div className="space-y-2">
              <Label htmlFor="staff-name">{st.name}</Label>
              <Input id="staff-name" name="name" defaultValue={member?.name} placeholder="Rahul Sharma" maxLength={60} required autoFocus={!member} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="staff-phone">{t.common.whatsapp}</Label>
              <PhoneInput id="staff-phone" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} required={phoneNeeded} />
            </div>
            {!fixedRole && (
              <fieldset>
                <legend className="mb-2 text-[15px] font-medium text-foreground">{st.role}</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { value: "WAITER", label: t.auth.roleWaiter },
                    { value: "MANAGER", label: t.auth.roleManager },
                  ].map((r) => (
                    <label
                      key={r.value}
                      className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-[1.5px] border-input bg-white px-3.5 text-[15px] font-medium transition-colors has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/35"
                    >
                      <input type="radio" name="role" value={r.value} defaultChecked={(member?.role ?? "WAITER") === r.value} className="size-5 shrink-0 accent-primary outline-none" />
                      {r.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <DialogFooter className={cn(canRemove && "max-sm:grid-cols-[auto_1fr_1fr] sm:grid sm:grid-cols-[auto_1fr_1fr]")}>
              {canRemove && (
                <Button type="button" variant="destructive" size="icon" onClick={remove} disabled={busy} aria-label={`${t.common.remove} ${member?.name}`}>
                  <Trash2 />
                </Button>
              )}
              <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? (member ? t.common.saving : st.adding) : member ? t.common.save : t.common.add}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}
