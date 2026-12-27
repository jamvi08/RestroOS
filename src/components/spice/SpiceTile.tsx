import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DotText } from "@/components/spice/DotText";
import { cn } from "@/lib/utils";

export const SPICE = {
  neel: "spice-neel",
  haldi: "spice-haldi",
  mirchi: "spice-mirchi",
  patta: "spice-patta",
  kokum: "spice-kokum",
  dalchini: "spice-dalchini",
  kaala: "spice-kaala",
  masoor: "spice-masoor",
};
export type Spice = keyof typeof SPICE;

/**
 * "+12%" against the period before. A change that is bad news (fewer sales, more
 * cancellations) gets a solid chip so it stands out; good news stays quiet.
 */
export function Delta({ pct, goodWhen = "up", label }: { pct: number; goodWhen?: "up" | "down"; label: string }) {
  const bad = pct !== 0 && (goodWhen === "up" ? pct < 0 : pct > 0) && Math.abs(pct) >= 5;
  return (
    <span
      title={label}
      className={cn("num inline-flex items-center rounded-[7px] px-1.5 py-0.5 text-[13px] leading-5 font-semibold", bad ? "bg-white text-destructive-strong" : "bg-current/15")}
    >
      <span className={bad ? undefined : "text-current"}>
        {pct > 0 ? "+" : pct < 0 ? "−" : "±"}
        {Math.abs(pct)}%
      </span>
      <span className="sr-only"> {label}</span>
    </span>
  );
}

/** Change in percent, or null when there is nothing fair to compare with. */
export const pctChange = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

/** One headline number on a spice-coloured tile. */
export function SpiceTile({
  spice,
  label,
  value,
  spoken,
  unit,
  hint,
  delta,
  goodWhen,
  versus = "",
  art,
  href,
  i = 0,
  className,
}: {
  spice: Spice;
  label: string;
  /** Printed in dots: digits, ₹ , . % L Cr h m */
  value: string;
  /** What a screen reader should say when `value` is shortened */
  spoken?: string;
  unit?: string;
  hint?: React.ReactNode;
  delta?: number | null;
  goodWhen?: "up" | "down";
  versus?: string;
  art?: React.ReactNode;
  href?: string;
  /** Place in the row, for the stagger */
  i?: number;
  className?: string;
}) {
  const style = { "--i": i } as React.CSSProperties;
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="text-[15px] leading-tight font-medium md:text-[17px]">{label}</span>
        {href && (
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-current/30 transition-colors group-hover/tile:bg-current/15">
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover/tile:translate-x-0.5 group-hover/tile:-translate-y-0.5" />
          </span>
        )}
      </span>
      {art && <span className="pointer-events-none my-auto flex min-h-0 justify-end pt-2 @[15rem]:justify-center @[30rem]:absolute @[30rem]:right-6 @[30rem]:bottom-6 @[30rem]:my-0">{art}</span>}
      <span className="mt-auto block pt-4">
        <span className="flex flex-wrap items-end gap-x-2.5 gap-y-1.5">
          <DotText value={value} label={unit ? `${spoken ?? value} ${unit}` : (spoken ?? value)} className="h-7 md:h-9" />
          {unit && <span aria-hidden className="text-sm font-medium">{unit}</span>}
          {delta != null && <Delta pct={delta} goodWhen={goodWhen} label={versus} />}
        </span>
        {hint && <span className="mt-2 block text-[13px] leading-snug md:text-sm">{hint}</span>}
      </span>
    </>
  );
  const cls = cn(
    "group/tile spice rise @container flex min-h-[148px] flex-col rounded-[22px] p-4 shadow-[0_24px_38px_-28px_rgb(20_23_43/0.75)] outline-none md:min-h-[212px] md:rounded-2xl md:p-5",
    SPICE[spice],
    className
  );
  return href ? (
    <Link href={href} className={cn(cls, "focus-visible:ring-4 focus-visible:ring-ring/40")} style={style}>
      {body}
    </Link>
  ) : (
    <div className={cls} style={style}>
      {body}
    </div>
  );
}
