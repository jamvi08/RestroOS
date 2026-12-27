"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Armchair, Pencil, Plus, Printer, QrCode, Trophy } from "lucide-react";
import { minutesText } from "@/components/dashboard/alerts";
import { EmptyState, PageHeader } from "@/components/dashboard/PageHeader";
import { usePulse } from "@/components/dashboard/PulseProvider";
import { QRCodeModal } from "@/components/tables/QRCodeModal";
import { TableForm } from "@/components/tables/TableForm";
import { printStickers } from "@/components/tables/stickers";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { STATE_TONE } from "@/components/waiter/labels";
import { useT } from "@/i18n/client";
import { formatPrice } from "@/lib/utils";

export type OwnerTable = {
  id: string;
  tableNumber: string;
  label: string;
  capacity: number;
  qrCodeToken: string;
  /** Last 30 days */
  bills: number;
  sales: number;
  mins: number | null;
};

export const orderUrl = (slug: string, token: string) => `${window.location.origin}/order/${slug}/${token}`;

export function TablesBoard({ tables, slug, restaurantName, currency }: { tables: OwnerTable[]; slug: string; restaurantName: string; currency: string }) {
  const t = useT();
  const tb = t.dash.tables;
  const router = useRouter();
  const { pulse } = usePulse();
  const [editing, setEditing] = useState<OwnerTable | "new" | null>(null);
  const [showing, setShowing] = useState<OwnerTable | null>(null);
  const [printing, setPrinting] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);

  const best = Math.max(0, ...tables.map((x) => x.sales));
  const price = (n: number) => formatPrice(Math.round(n), currency);

  const printAll = () => {
    // Draw every code now: the print window has to open inside this tap
    flushSync(() => setPrinting(true));
    const codes = [...(sheet.current?.querySelectorAll("svg") ?? [])].map((x) => x.outerHTML);
    printStickers(
      tables.map((x, i) => ({ title: t.common.table(x.tableNumber), svg: codes[i] ?? "" })),
      restaurantName,
      tb.scanToOrder
    );
    setPrinting(false);
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        title={tb.title}
        description={
          tables.length > 0
            ? tb.summary(
                tables.length,
                tables.reduce((n, x) => n + x.capacity, 0)
              )
            : undefined
        }
        actions={
          <>
            {tables.length > 1 && (
              <Button variant="outline" onClick={printAll}>
                <Printer /> {tb.printAll}
              </Button>
            )}
            <Button onClick={() => setEditing("new")}>
              <Plus /> {tb.addTable}
            </Button>
          </>
        }
      />

      {tables.length === 0 ? (
        <EmptyState
          icon={QrCode}
          title={tb.noTables}
          action={
            <Button onClick={() => setEditing("new")}>
              <Plus /> {tb.firstTable}
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-3">
          {tables.map((x) => {
            const live = pulse.floor.find((f) => f.id === x.id);
            const state = live?.state ?? "FREE";
            const mins = live?.since ? Math.max(0, Math.floor((new Date(pulse.at).getTime() - new Date(live.since).getTime()) / 60000)) : null;
            return (
              <li key={x.id} className="flex flex-col rounded-[22px] border border-white/70 bg-card p-4 shadow-panel md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.02em] break-words text-foreground">{t.common.table(x.tableNumber)}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-[15px] text-muted-foreground">
                      <Armchair aria-hidden className="size-4 shrink-0" />
                      <span className="min-w-0 truncate">
                        {t.common.seats(x.capacity)}
                        {x.label && ` · ${x.label}`}
                      </span>
                    </p>
                  </div>
                  <Chip tone={STATE_TONE[state]}>{t.waiter.state[state]}</Chip>
                </div>

                {live && state !== "FREE" && (
                  <Link href={`/waiter/tables/${x.id}`} className="mt-3 flex items-baseline justify-between gap-3 rounded-lg bg-muted px-3.5 py-2.5 text-[15px] outline-none hover:bg-[#e8e0d2] focus-visible:ring-3 focus-visible:ring-ring/35">
                    <span className="num font-semibold text-foreground">{price(live.runningTotal)}</span>
                    {mins !== null && <span className="text-[#55575e]">{minutesText(mins, t.time)}</span>}
                  </Link>
                )}

                <div className="mt-4 border-t border-border pt-3.5">
                  <p className="flex items-center justify-between gap-2 text-[13px] text-muted-foreground">
                    {t.dash.ranges["30d"]}
                    {best > 0 && x.sales === best && tables.length > 2 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-warning">
                        <Trophy aria-hidden className="size-3.5" /> {tb.earnsMost}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 flex items-baseline gap-3">
                    <span className="num text-lg font-semibold text-foreground">{price(x.sales)}</span>
                    <span aria-hidden className="h-2 flex-1 self-center overflow-hidden rounded-full bg-[#ece5d9]">
                      <span className="block h-full rounded-full bg-[#3a4bb0]" style={{ width: `${best > 0 ? (x.sales / best) * 100 : 0}%` }} />
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {t.dash.sales.billsN(x.bills)}
                    {x.mins !== null && ` · ${tb.usually(x.mins)}`}
                  </p>
                </div>

                <div className="mt-auto flex gap-2 pt-4">
                  <Button variant="outline-primary" size="sm" onClick={() => setShowing(x)} className="flex-1">
                    <QrCode /> {tb.showQr}
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label={`${t.common.edit} ${t.common.table(x.tableNumber)}`} onClick={() => setEditing(x)}>
                    <Pencil />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {printing && (
        <div ref={sheet} hidden>
          {tables.map((x) => (
            <QRCodeSVG key={x.id} value={orderUrl(slug, x.qrCodeToken)} level="H" marginSize={1} />
          ))}
        </div>
      )}

      {editing && (
        <TableForm
          table={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
      {showing && (
        <QRCodeModal
          table={showing}
          url={orderUrl(slug, showing.qrCodeToken)}
          restaurantName={restaurantName}
          onClose={() => setShowing(null)}
          onNewCode={(qrCodeToken) => {
            setShowing({ ...showing, qrCodeToken });
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
