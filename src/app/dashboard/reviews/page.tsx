import Link from "next/link";
import { SmilePlus } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { ratings, requestSpeed, reviews } from "@/lib/insights";
import { formatSpan, formatWeekdayLong } from "@/lib/dates";
import { periodFor, RANGE_KEYS } from "@/lib/ranges";
import { EmptyState, PageHeader, Panel } from "@/components/dashboard/PageHeader";
import { RangeTabs, pickRange } from "@/components/dashboard/RangeTabs";
import { RefreshOnActivity } from "@/components/dashboard/PulseProvider";
import { FACE, Pager, ReviewLine } from "@/components/dashboard/bits";
import { Delta, pctChange } from "@/components/spice/SpiceTile";
import { DotText } from "@/components/spice/DotText";
import { SegmentedLinks } from "@/components/ui/segmented";
import { cn, commas } from "@/lib/utils";

const PAGE_SIZE = 40;
const SHOW = ["all", "comments", "3", "2", "1"] as const;
const BAR = { 3: "#1b7a45", 2: "#e07f22", 1: "#c23a28" } as const;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [{ restaurantId, lang, t }, params] = await Promise.all([requireManagerPage(), searchParams]);
  const rt = t.dash.reviews;
  const h = t.dash.home;
  const range = pickRange(params.range ?? "30d", RANGE_KEYS);
  const show = pickRange(params.rating ?? params.show, SHOW);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const p = periodFor(range);
  const versus = t.dash.versus[range](formatWeekdayLong(p.prevFrom, lang));
  const link = (to: { show?: string; page?: number }) => {
    const q = new URLSearchParams({ range });
    if ((to.show ?? show) !== "all") q.set("show", to.show ?? show);
    if (to.page && to.page > 1) q.set("page", String(to.page));
    return `/dashboard/reviews?${q}`;
  };

  const rating = show === "all" || show === "comments" ? undefined : Number(show);
  const [count, speed, withComment, list, ever] = await Promise.all([
    ratings(restaurantId, p),
    requestSpeed(restaurantId, p),
    prisma.feedback.count({ where: { restaurantId, createdAt: { gte: p.from, lt: p.to }, NOT: [{ comment: "" }, { comment: null }] } }),
    reviews(restaurantId, p, { rating, onlyComments: show === "comments", skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.feedback.count({ where: { restaurantId } }),
  ]);

  if (ever === 0) {
    return (
      <div className="space-y-6 md:space-y-8">
        <PageHeader title={rt.title} />
        <EmptyState icon={SmilePlus} title={rt.none} description={rt.noneText} />
      </div>
    );
  }

  const total = count.now.good + count.now.okay + count.now.bad;
  const before = count.before.good + count.before.okay + count.before.bad;
  const happy = total > 0 ? Math.round((count.now.good / total) * 100) : null;
  const change = happy !== null && total >= 5 && before >= 5 ? happy - Math.round((count.before.good / before) * 100) : null;
  const split = [
    { value: 3 as const, n: count.now.good },
    { value: 2 as const, n: count.now.okay },
    { value: 1 as const, n: count.now.bad },
  ];
  const listed = show === "comments" ? withComment : (split.find((s) => s.value === rating)?.n ?? total);
  const speedMins = speed.now.mins === null ? null : Math.max(1, Math.round(speed.now.mins));

  return (
    <div className="space-y-6 md:space-y-8">
      <RefreshOnActivity />
      <PageHeader
        title={rt.title}
        description={formatSpan(p.from, p.to, lang)}
        actions={<RangeTabs label={t.dash.ranges.label} basePath="/dashboard/reviews" current={range} options={RANGE_KEYS.map((r) => ({ value: r, label: t.dash.ranges[r] }))} />}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(300px,380px)_minmax(0,1fr)] xl:items-start xl:gap-5">
        <div className="min-w-0 space-y-5 xl:sticky xl:top-6">
          <section className="spice spice-dalchini rounded-[22px] p-5 shadow-panel md:rounded-2xl md:p-6">
            <p className="text-[17px] font-medium">{h.happy}</p>
            <p className="mt-5 flex flex-wrap items-end gap-3">
              <DotText value={happy === null ? "–" : `${happy}%`} label={happy === null ? "–" : `${happy}%`} className="h-12" />
              {change !== null && <Delta pct={change} label={versus} />}
            </p>
            <p className="mt-3 text-sm">{total > 0 ? h.happyHint(total) : h.noRatings}</p>
          </section>

          {total > 0 && (
            <Panel bodyClassName="-mx-2 -my-1">
              <ul>
                {split.map(({ value, n }, i) => {
                  const { Icon, cls } = FACE[value];
                  return (
                    <li key={value}>
                      <Link
                        href={link({ show: show === String(value) ? "all" : String(value) })}
                        scroll={false}
                        aria-current={show === String(value) ? "true" : undefined}
                        className={cn("flex items-center gap-3 rounded-xl px-2 py-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/35", show === String(value) && "bg-muted")}
                      >
                        <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-[11px]", cls)}>
                          <Icon className="size-5" />
                        </span>
                        <span className="min-w-0 flex-1 space-y-1.5">
                          <span className="flex items-baseline justify-between gap-2 text-[15px]">
                            <span className="font-medium text-foreground">{t.customer.rate[value - 1]}</span>
                            <span className="num text-foreground">
                              {commas(n)}
                              <span className="ml-2 inline-block w-10 text-right text-sm text-muted-foreground">{Math.round((n / total) * 100)}%</span>
                            </span>
                          </span>
                          <span className="block h-1.5 overflow-hidden rounded-full bg-[#ece5d9]">
                            <span className="grow-x block h-full rounded-full" style={{ width: `${(n / total) * 100}%`, background: BAR[value], "--i": i } as React.CSSProperties} />
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}

          <Panel title={rt.speed} sub={rt.speedSub}>
            {speedMins === null ? (
              <p className="text-[15px] text-muted-foreground">{rt.noCalls}</p>
            ) : (
              <div className="space-y-2">
                <p className="flex flex-wrap items-baseline gap-x-2.5 text-3xl font-semibold tracking-[-0.03em] text-foreground">
                  <span title={rt.speedHint}>
                    {speedMins} {t.time.minUnit}
                  </span>
                  {speed.before.mins !== null && speed.before.calls >= 5 && speed.now.calls >= 5 && pctChange(speed.now.mins!, speed.before.mins) !== 0 && (
                    <span className="text-sm font-normal tracking-normal text-muted-foreground">
                      {pctChange(speed.now.mins!, speed.before.mins)! > 0 ? "+" : "−"}
                      {Math.abs(pctChange(speed.now.mins!, speed.before.mins)!)}% {versus}
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{rt.speedHint}.</p>
                <p className={cn("text-sm", speed.now.slow > 0 ? "text-foreground" : "text-muted-foreground")}>{rt.slow(speed.now.slow, speed.now.calls)}</p>
              </div>
            )}
          </Panel>
        </div>

        <section className="min-w-0 space-y-4">
          <SegmentedLinks
            label={rt.show}
            current={show}
            className="w-fit"
            options={[
              { value: "all", label: `${rt.all} ${commas(total)}`, href: link({ show: "all" }) },
              { value: "comments", label: `${rt.comments} ${commas(withComment)}`, href: link({ show: "comments" }) },
              { value: "1", label: `${t.customer.rate[0]} ${commas(count.now.bad)}`, href: link({ show: "1" }) },
            ]}
          />
          {list.length === 0 ? (
            <EmptyState icon={SmilePlus} title={rt.noneHere} />
          ) : (
            <Panel>
              <ul className="divide-y divide-border">
                {list.map((r) => (
                  <ReviewLine key={r.id} review={r} t={t} lang={lang} />
                ))}
              </ul>
            </Panel>
          )}
          <Pager page={page} pages={Math.max(1, Math.ceil(listed / PAGE_SIZE))} href={(n) => link({ page: n })} t={t} />
        </section>
      </div>
    </div>
  );
}
