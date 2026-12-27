import { cn, formatPrice } from "@/lib/utils";

/**
 * The panel's charts, drawn with plain boxes. Rules they all follow: one colour
 * per series, value on hover and on keyboard focus, the same numbers one tap away
 * as a table, and text never in the data colour.
 */

/** ₹0, ₹5k, ₹1.2L for the scale beside a chart. */
export function axisNumber(n: number, currency = "") {
  if (n >= 1e7) return `${currency}${+(n / 1e7).toFixed(1)}Cr`;
  if (n >= 1e5) return `${currency}${+(n / 1e5).toFixed(1)}L`;
  if (n >= 1000) return `${currency}${+(n / 1000).toFixed(1)}k`;
  return `${currency}${+n.toFixed(1)}`;
}

/** Top of the scale: the next round number, split into even steps. */
export function niceScale(max: number, steps = 4) {
  if (max <= 0) return { top: 1, ticks: [0] };
  const rough = max / steps;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * base).find((s) => s >= rough)!;
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

export type Column = {
  key: string;
  /** Under the column (only every `labelEvery`th one is shown) */
  axis: string;
  /** In the tooltip and table: "Tue 21 Oct", "8 pm" */
  label: string;
  value: number;
  /** The normal amount for this slot, drawn as a dashed mark */
  usual?: number | null;
  /** Hasn't happened yet */
  future?: boolean;
};

export function ColumnChart({
  data,
  labelEvery = 1,
  dark = false,
  format,
  axisFormat = (n) => axisNumber(n),
  usualLabel,
  height = "h-52",
}: {
  data: Column[];
  labelEvery?: number;
  /** On a navy card */
  dark?: boolean;
  format: (n: number) => string;
  axisFormat?: (n: number) => string;
  usualLabel?: string;
  height?: string;
}) {
  const { top, ticks } = niceScale(Math.max(0, ...data.map((d) => Math.max(d.value, d.usual ?? 0))));
  const muted = dark ? "text-[#b4b6c6]" : "text-muted-foreground";
  return (
    <div className="flex gap-2.5">
      <div className={cn("num relative w-10 shrink-0 text-right text-[11px]", height, muted)} aria-hidden>
        {ticks.map((v) => (
          <span key={v} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(v / top) * 100}%` }}>
            {axisFormat(v)}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className={cn("relative", height)}>
          {ticks.map((v) => (
            <span key={v} aria-hidden className={cn("absolute inset-x-0 h-px", dark ? (v === 0 ? "bg-white/25" : "bg-white/10") : v === 0 ? "bg-input" : "bg-border")} style={{ bottom: `${(v / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex gap-0.5" role="list">
            {data.map((d, i) => {
              // Keep the tooltip inside the chart near the edges (no sideways scroll on phones)
              const align = i < data.length / 3 ? "left-0" : i >= (data.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
              const usual = d.usual ?? null;
              const spoken = `${d.label}: ${d.future ? "–" : format(d.value)}${usual !== null && usualLabel ? `, ${usualLabel} ${format(usual)}` : ""}`;
              return (
                <div key={d.key} role="listitem" tabIndex={0} aria-label={spoken} className="group/col relative flex h-full min-w-0 flex-1 items-end justify-center outline-none">
                  <span aria-hidden className={cn("absolute inset-0 rounded-md opacity-0 group-hover/col:opacity-100 group-focus-visible/col:opacity-100", dark ? "bg-white/8" : "bg-muted")} />
                  {!d.future && d.value > 0 && (
                    <span
                      className={cn("grow-y relative block w-[72%] max-w-6 min-w-[3px] rounded-t-[4px]", dark ? "bg-marigold" : "bg-[#3a4bb0]")}
                      style={{ height: `max(3px, ${(d.value / top) * 100}%)`, "--i": i } as React.CSSProperties}
                    />
                  )}
                  {usual !== null && usual > 0 && (
                    <span
                      aria-hidden
                      className={cn("absolute inset-x-0 border-t-2 border-dashed", dark ? "border-[#8f93c4]" : "border-[#8a8d98]")}
                      style={{ bottom: `${(usual / top) * 100}%` }}
                    />
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute bottom-full z-20 mb-2 hidden rounded-lg px-3 py-2 text-left whitespace-nowrap shadow-float group-hover/col:block group-focus-visible/col:block",
                      dark ? "bg-card text-foreground" : "bg-navy text-white",
                      align
                    )}
                  >
                    <span className={cn("block text-[13px]", dark ? "text-muted-foreground" : "text-[#b4b6c6]")}>{d.label}</span>
                    {!d.future && <span className="block text-[15px] font-semibold">{format(d.value)}</span>}
                    {usual !== null && usualLabel && (
                      <span className={cn("block text-[13px]", dark ? "text-muted-foreground" : "text-[#b4b6c6]")}>
                        {usualLabel}: {format(usual)}
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className={cn("mt-2 flex gap-0.5 text-[12px]", muted)} aria-hidden>
          {data.map((d, i) => (
            <span key={d.key} className="flex min-w-0 flex-1 justify-center">
              <span className="whitespace-nowrap">{i % labelEvery === 0 ? d.axis : ""}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The chart's numbers as a plain table, for anyone who can't or won't read bars. */
export function ChartTable({ summary, heads, rows, dark = false }: { summary: string; heads: string[]; rows: { key: string; cells: string[] }[]; dark?: boolean }) {
  return (
    <details className="text-sm">
      <summary className={cn("inline-flex min-h-10 items-center rounded-md font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40", dark ? "text-marigold" : "text-primary")}>{summary}</summary>
      <div className="max-h-72 overflow-auto">
        <table className="mt-1 w-full text-left">
          <thead>
            <tr className={dark ? "text-[#b4b6c6]" : "text-muted-foreground"}>
              {heads.map((h, i) => (
                <th key={h} className={cn("py-1.5 font-medium", i > 0 && "text-right")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={cn("border-t", dark ? "border-white/10" : "border-border")}>
                {r.cells.map((c, i) => (
                  <td key={i} className={cn("py-1.5", i > 0 && "num text-right")}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Ranked bars: name and number above, bar below. */
export function BarList({ rows }: { rows: { key: string; name: string; value: number; display: string; sub?: string }[] }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.key} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-[15px]">
            <span className="min-w-0 truncate font-medium text-foreground">{r.name}</span>
            <span className="num shrink-0 text-foreground">
              {r.display}
              {r.sub && <span className="ml-2 inline-block w-9 text-right text-sm text-muted-foreground">{r.sub}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#ece5d9]">
            <div className="grow-x h-full rounded-full bg-[#3a4bb0]" style={{ width: `${max > 0 ? Math.max(2, (r.value / max) * 100) : 0}%`, "--i": i } as React.CSSProperties} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// Light to dark in one colour: the busier, the darker
const HEAT = ["#e2914a", "#c96f26", "#a14f14", "#74330b"];
const EMPTY = "#f1ebe1";

/** Weekdays down, hours across, darker = busier. */
export function HeatGrid({
  rows,
  hours,
  quietLabel,
  busyLabel,
  currency,
}: {
  rows: { key: string; short: string; long: string; values: number[] }[];
  hours: { hour: number; label: string }[];
  quietLabel: string;
  busyLabel: string;
  currency: string;
}) {
  const max = Math.max(0, ...rows.flatMap((r) => r.values));
  const shade = (v: number) => (v <= 0 || max <= 0 ? EMPTY : HEAT[Math.min(HEAT.length - 1, Math.floor((v / max) * HEAT.length))]);
  return (
    <div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `2.6rem repeat(${hours.length}, minmax(0, 1fr))` }}>
        {rows.map((r, y) => [
          <span key={r.key} className="self-center pr-1 text-[13px] text-[#55575e]">
            {r.short}
          </span>,
          ...hours.map((h, x) => {
            const v = r.values[x];
            const align = x < hours.length / 3 ? "left-0" : x >= (hours.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
            const amount = formatPrice(Math.round(v), currency);
            return (
              <span
                key={`${r.key}-${h.hour}`}
                tabIndex={v > 0 ? 0 : undefined}
                role="img"
                aria-label={`${r.long} ${h.label}: ${amount}`}
                className="group/cell relative h-7 rounded-[6px] outline-none hover:ring-2 hover:ring-foreground focus-visible:ring-2 focus-visible:ring-foreground md:h-8"
                style={{ background: shade(v) }}
              >
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute z-20 hidden rounded-lg bg-navy px-3 py-2 whitespace-nowrap text-white shadow-float group-hover/cell:block group-focus-visible/cell:block",
                    y < 2 ? "top-full mt-2" : "bottom-full mb-2",
                    align
                  )}
                >
                  <span className="block text-[13px] text-[#b4b6c6]">
                    {r.long}, {h.label}
                  </span>
                  <span className="block text-[15px] font-semibold">{amount}</span>
                </span>
              </span>
            );
          }),
        ])}
        <span />
        {hours.map((h, i) => (
          <span key={h.hour} aria-hidden className="flex justify-center pt-1 text-[12px] whitespace-nowrap text-muted-foreground">
            {i % 3 === 0 ? h.label : ""}
          </span>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-1.5 text-[13px] text-muted-foreground" aria-hidden>
        {quietLabel}
        {[EMPTY, ...HEAT].map((c) => (
          <span key={c} className="h-3 w-6 rounded-[4px]" style={{ background: c }} />
        ))}
        {busyLabel}
      </div>
    </div>
  );
}
