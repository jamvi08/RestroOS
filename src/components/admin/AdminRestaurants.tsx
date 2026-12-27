"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Check, ChevronDown, Mail, MapPin, MessageCircle, Phone, RotateCcw, Search, Store, X } from "lucide-react";
import { EmptyState, SectionTitle } from "@/components/dashboard/PageHeader";
import { pctChange } from "@/components/spice/SpiceTile";
import { Button, buttonVariants } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { useConfirm } from "@/components/ui/confirm";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { SegmentedLinks } from "@/components/ui/segmented";
import { formatDayMonth } from "@/lib/dates";
import { needsCall, type Health, type PlatformRestaurant } from "@/lib/platform-health";
import { send } from "@/lib/send";
import { cn, commas, errorText, formatPrice } from "@/lib/utils";
import type { AdminView } from "./views";

type Status = "PENDING" | "APPROVED" | "REJECTED";

const TONE: Record<Health, ChipTone> = { WAITING: "marigold", LIVE: "green", SLOWING: "amber", QUIET: "red", SETUP: "indigo", BLOCKED: "plain" };
const days = (n: number) => (n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`);

/** The state in words, with the number that explains it. */
function stateText(r: PlatformRestaurant) {
  if (r.health === "QUIET") return `No orders for ${r.quietDays} days`;
  if (r.health === "SLOWING") return `${r.week} orders this week, usually ${r.usualWeek}`;
  if (r.health === "SETUP") return [r.dishes === 0 && "no menu", r.tables === 0 && "no tables", r.waiters === 0 && "no waiter"].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase()) || "Ready, no order yet";
  return null;
}
const NAME: Record<Health, string> = { WAITING: "Waiting", LIVE: "Live", SLOWING: "Slowing down", QUIET: "Gone quiet", SETUP: "Setting up", BLOCKED: "Blocked" };

function Contact({ r }: { r: PlatformRestaurant }) {
  return (
    <ul className="space-y-2 text-[15px] text-[#55575e]">
      {r.ownerEmail && (
        <li className="flex gap-2.5">
          <Mail role="img" aria-label="Email" className="mt-0.5 size-[18px] shrink-0" /> <span className="min-w-0 break-all">{r.ownerEmail}</span>
        </li>
      )}
      {r.phone && (
        <li className="flex gap-2.5">
          <Phone role="img" aria-label="Phone" className="mt-0.5 size-[18px] shrink-0" /> <span className="num">{r.phone}</span>
        </li>
      )}
      {r.address && (
        <li className="flex gap-2.5">
          <MapPin role="img" aria-label="Address" className="mt-0.5 size-[18px] shrink-0" /> <span className="min-w-0 break-words">{r.address}</span>
        </li>
      )}
    </ul>
  );
}

/** Orders a day for two weeks, as small bars. */
function Bars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <span aria-hidden className="flex h-8 items-end gap-[3px]">
      {values.map((v, i) => (
        <span key={i} className={cn("w-[5px] rounded-[2px]", v > 0 ? "bg-primary" : "bg-[#ddd5c7]")} style={{ height: `${v > 0 ? Math.max(12, (v / max) * 100) : 8}%` }} />
      ))}
    </span>
  );
}

const cols = "lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.5fr)_7.5rem_5rem_10rem_7.5rem_1.25rem]";

export function AdminRestaurants({ restaurants, view }: { restaurants: PlatformRestaurant[]; view: AdminView }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const { confirm, confirmDialog } = useConfirm();

  const setStatus = async (r: PlatformRestaurant, status: Status) => {
    if (status === "REJECTED") {
      const open = r.health !== "WAITING";
      const ok = await confirm({
        title: `${open ? "Block" : "Reject"} ${r.name}?`,
        text: open ? "The owner and staff lose access, and guests can't order from the QR menu." : "The owner will see that the restaurant was not approved.",
        yes: open ? "Block" : "Reject",
        danger: true,
      });
      if (!ok) return;
    }
    setBusyId(r.id);
    setError(null);
    try {
      await send(`/api/admin/restaurants/${r.id}`, { status }, "PATCH");
      router.refresh();
    } catch (err) {
      setError(errorText(err, "Could not update the restaurant."));
    } finally {
      setBusyId(null);
    }
  };

  const waiting = restaurants.filter((r) => r.health === "WAITING");
  const known = restaurants.filter((r) => r.health !== "WAITING");
  const inView: Record<AdminView, (r: PlatformRestaurant) => boolean> = {
    all: () => true,
    live: (r) => r.week > 0 && r.health !== "BLOCKED",
    call: needsCall,
    setup: (r) => r.health === "SETUP",
    blocked: (r) => r.health === "BLOCKED",
  };
  const label: Record<AdminView, string> = { all: "All", live: "Ordering", call: "Need a call", setup: "Setting up", blocked: "Blocked" };
  const q = query.trim().toLowerCase();
  const shown = known
    .filter(inView[view])
    .filter((r) => !q || [r.name, r.ownerName, r.ownerEmail, r.phone, r.address].some((x) => x?.toLowerCase().includes(q)))
    .sort((a, b) => b.sales - a.sales || b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      {error && <Notice>{error}</Notice>}

      {waiting.length > 0 && (
        <section className="space-y-4">
          <SectionTitle title={`Waiting for approval · ${waiting.length}`} />
          <ul className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
            {waiting.map((r) => (
              <li key={r.id} className="flex flex-col gap-4 rounded-[22px] border border-white/70 bg-card p-5 shadow-panel">
                <div>
                  <h3 className="text-xl leading-snug font-semibold tracking-[-0.02em] break-words text-foreground">{r.name}</h3>
                  <p className="mt-0.5 text-[15px] text-[#55575e]">
                    {r.ownerName && `${r.ownerName}, `}signed up {days(r.quietDays)}
                  </p>
                </div>
                <Contact r={r} />
                <div className="mt-auto grid grid-cols-2 gap-2.5">
                  <Button variant="destructive" className="px-3" disabled={busyId === r.id} onClick={() => setStatus(r, "REJECTED")}>
                    <X /> Reject
                  </Button>
                  <Button variant="success" className="px-3" disabled={busyId === r.id} onClick={() => setStatus(r, "APPROVED")}>
                    <Check /> Approve
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="list" className="scroll-mt-4 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedLinks
            label="Show"
            current={view}
            options={(Object.keys(label) as AdminView[]).map((v) => ({ value: v, label: `${label[v]} ${known.filter(inView[v]).length}`, href: v === "all" ? "/admin" : `/admin?show=${v}` }))}
          />
          <div className="relative lg:w-80">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#5f6169]" />
            <Input type="search" aria-label="Search restaurants" placeholder="Name, owner, phone or email" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-12" />
          </div>
        </div>

        {shown.length === 0 ? (
          <EmptyState icon={Store} title={q ? `Nothing found for “${query.trim()}”` : view === "call" ? "Nobody needs a call" : "No restaurants here"} />
        ) : (
          <div className="overflow-hidden rounded-[22px] border border-white/70 bg-card shadow-panel md:rounded-2xl">
            <div aria-hidden className={cn("eyebrow hidden gap-5 border-b border-border px-6 py-3 text-muted-foreground lg:grid", cols)}>
              <span>Restaurant</span>
              <span>State</span>
              <span>14 days</span>
              <span className="text-right">Orders</span>
              <span className="text-right">Sales, 30 days</span>
              <span className="text-right">Last order</span>
            </div>
            <ul className="divide-y divide-border">
              {shown.map((r) => {
                const change = pctChange(r.sales, r.salesBefore);
                const digits = (r.phone ?? "").replace(/\D/g, "").slice(-10);
                const state = stateText(r);
                return (
                  <li key={r.id}>
                    <details className="group">
                      <summary className={cn("grid list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-4 outline-none hover:bg-muted/60 focus-visible:bg-muted md:px-6 lg:min-h-[76px] lg:gap-5 lg:py-3 [&::-webkit-details-marker]:hidden", cols)}>
                        <span className="min-w-0">
                          <span className="block text-[17px] leading-snug font-semibold tracking-[-0.01em] break-words text-foreground">{r.name}</span>
                          {r.ownerName && <span className="block truncate text-sm text-muted-foreground">{r.ownerName}</span>}
                        </span>
                        <span className="col-start-1 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 lg:col-auto lg:block">
                          <Chip tone={TONE[r.health]}>{r.health === "BLOCKED" && !r.lastOrderAt ? "Rejected" : NAME[r.health]}</Chip>
                          {state && <span className="text-sm leading-snug text-[#55575e] lg:mt-1 lg:block">{state}</span>}
                        </span>
                        <span className="max-lg:hidden">
                          <Bars values={r.daily} />
                        </span>
                        <span className="num text-right text-base text-foreground max-lg:hidden">
                          <span className="sr-only">Orders in 30 days: </span>
                          {commas(r.orders)}
                        </span>
                        <span className="col-start-2 row-start-1 text-right lg:col-auto lg:row-auto">
                          <span className="sr-only">Sales in 30 days: </span>
                          <span className="num block text-[17px] font-semibold text-foreground">{formatPrice(Math.round(r.sales))}</span>
                          {change !== null && r.health !== "BLOCKED" && (
                            <Chip tone={change <= -5 ? "red" : change >= 5 ? "green" : "plain"} title="Against the 30 days before" className="num mt-0.5">
                              {change > 0 ? "+" : change < 0 ? "−" : "±"}
                              {Math.abs(change)}%<span className="sr-only"> against the 30 days before</span>
                            </Chip>
                          )}
                        </span>
                        <span className="text-right text-[15px] text-[#55575e] max-lg:hidden">
                          <span className="sr-only">Last order: </span>
                          {r.lastOrderAt ? days(r.quietDays) : "never"}
                        </span>
                        <ChevronDown aria-hidden className="col-start-2 row-start-2 size-5 justify-self-end text-muted-foreground transition-transform group-open:rotate-180 lg:col-auto lg:row-auto" />
                      </summary>
                      <div className="grid gap-5 bg-muted/55 px-4 py-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:gap-8 md:px-6">
                        <Contact r={r} />
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 self-start text-[15px]">
                          {(
                            [
                              ["Joined", formatDayMonth(new Date(r.createdAt)) + ` ${new Date(r.createdAt).getFullYear()}`],
                              ["Orders, 30 days", commas(r.orders)],
                              ["Last order", r.lastOrderAt ? days(r.quietDays) : "never"],
                              ["Dishes", r.dishes],
                              ["Tables", r.tables],
                              ["Waiters", r.waiters],
                            ] as const
                          ).map(([k, v]) => (
                            <div key={k} className="contents">
                              <dt className="text-[#55575e]">{k}</dt>
                              <dd className="num text-foreground">{v}</dd>
                            </div>
                          ))}
                        </dl>
                        <div className="flex flex-wrap gap-2.5 self-start md:w-44 md:flex-col">
                          {digits.length === 10 && (
                            <>
                              <a href={`tel:+91${digits}`} className={cn(buttonVariants({ variant: "outline" }), "max-md:flex-1")}>
                                <Phone /> Call
                              </a>
                              <a href={`https://wa.me/91${digits}`} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }), "max-md:flex-1")}>
                                <MessageCircle /> WhatsApp
                              </a>
                            </>
                          )}
                          {r.health === "BLOCKED" ? (
                            <Button variant="outline" className="max-md:flex-1" disabled={busyId === r.id} onClick={() => setStatus(r, r.lastOrderAt ? "APPROVED" : "PENDING")}>
                              <RotateCcw /> {r.lastOrderAt ? "Unblock" : "Check again"}
                            </Button>
                          ) : (
                            <Button variant="destructive" className="max-md:flex-1" disabled={busyId === r.id} onClick={() => setStatus(r, "REJECTED")}>
                              <Ban /> Block
                            </Button>
                          )}
                        </div>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
      {confirmDialog}
    </>
  );
}
