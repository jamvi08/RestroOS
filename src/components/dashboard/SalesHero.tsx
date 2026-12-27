"use client";

import { useState } from "react";
import { DotText } from "@/components/spice/DotText";
import { Delta } from "@/components/spice/SpiceTile";
import { ChartTable, ColumnChart, axisNumber } from "@/components/dashboard/charts";
import { SegmentedButtons } from "@/components/ui/segmented";
import { cn, dotMoney, formatPrice } from "@/lib/utils";

export type Metric = "sales" | "orders" | "avgBill";
export type HeroPoint = { key: string; axis: string; label: string; future: boolean; now: Record<Metric, number>; usual: Record<Metric, number> | null };
type Headline = { value: number | null; delta: number | null };

/** The big chart: sales, orders or average bill over the period, against a normal one. */
export function SalesHero({
  points,
  headlines,
  labels,
  labelEvery,
  currency,
}: {
  points: HeroPoint[];
  headlines: Record<Metric, Headline>;
  labels: { metrics: Record<Metric, string>; choose: string; versus: string; usual: string; seeTable: string; when: string };
  labelEvery: number;
  currency: string;
}) {
  const [metric, setMetric] = useState<Metric>("sales");
  const money = metric !== "orders";
  const format = (n: number) => formatPrice(Math.round(n), money ? currency : "");
  const head = headlines[metric];
  const hasUsual = points.some((p) => p.usual && p.usual[metric] > 0);

  return (
    <section className="rounded-[22px] bg-navy p-4 text-white shadow-float md:rounded-2xl md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2.5">
          <p className="text-[15px] text-[#b4b6c6]">{labels.metrics[metric]}</p>
          <p className="flex flex-wrap items-end gap-x-3 gap-y-2 text-marigold" aria-live="polite">
            <DotText
              key={metric}
              value={head.value === null ? "–" : money ? dotMoney(head.value, currency) : format(head.value)}
              label={head.value === null ? "–" : format(head.value)}
              className="h-10 md:h-12"
            />
            {head.delta !== null && (
              <span className="flex items-center gap-2 text-white">
                <Delta pct={head.delta} label={labels.versus} />
                <span aria-hidden className="text-sm text-[#b4b6c6]">
                  {labels.versus}
                </span>
              </span>
            )}
          </p>
        </div>
        <SegmentedButtons
          label={labels.choose}
          current={metric}
          onChange={setMetric}
          options={(["sales", "orders", "avgBill"] as const).map((m) => ({ value: m, label: labels.metrics[m] }))}
          className="border-white/12 bg-white/6"
          itemClassName={(active) => (active ? "bg-marigold text-navy" : "text-[#c9cad6] hover:text-white")}
        />
      </div>

      <div className="mt-8">
        <ColumnChart
          key={metric}
          dark
          data={points.map((p) => ({ key: p.key, axis: p.axis, label: p.label, value: p.now[metric], usual: p.usual ? p.usual[metric] : null, future: p.future }))}
          labelEvery={labelEvery}
          format={format}
          axisFormat={(n) => axisNumber(n, money ? currency : "")}
          usualLabel={labels.usual}
          height="h-56 md:h-64"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6">
        <ChartTable
          dark
          summary={labels.seeTable}
          heads={[labels.when, labels.metrics[metric], ...(hasUsual ? [labels.usual] : [])]}
          rows={points.map((p) => ({
            key: p.key,
            cells: [p.label, p.future ? "–" : format(p.now[metric]), ...(hasUsual ? [p.usual ? format(p.usual[metric]) : "–"] : [])],
          }))}
        />
        {hasUsual && (
          <p className="flex items-center gap-4 py-2 text-[13px] text-[#c9cad6]" aria-hidden>
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-[3px] bg-marigold" /> {labels.metrics[metric]}
            </span>
            <span className={cn("flex items-center gap-2")}>
              <span className="w-5 border-t-2 border-dashed border-[#8f93c4]" /> {labels.usual}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
