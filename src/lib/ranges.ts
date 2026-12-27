import { istDayStart, TIME_ZONE } from "@/lib/dates";

/**
 * Date ranges for the owner's numbers, and the fair period to compare each with.
 * Restaurants run on a weekly rhythm, so today is compared with the same weekday
 * last week up to this time of day, not with yesterday.
 */
export const RANGE_KEYS = ["today", "yesterday", "7d", "30d", "month", "lastMonth"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export type Period = { key: RangeKey; from: Date; to: Date; prevFrom: Date; prevTo: Date; days: number };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight IST on the 1st of this month, or `monthsAgo` months before. */
export function istMonthStart(monthsAgo = 0, now = new Date()) {
  const [y, m] = now.toLocaleDateString("en-CA", { timeZone: TIME_ZONE }).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - monthsAgo, 1) - 330 * 60 * 1000);
}

export function periodFor(key: RangeKey, now = new Date()): Period {
  const back = (days: number) => new Date(now.getTime() - days * DAY_MS);
  const lastDays = (days: number): Period => ({ key, days, from: istDayStart(days - 1), to: now, prevFrom: istDayStart(days * 2 - 1), prevTo: back(days) });

  if (key === "7d") return lastDays(7);
  if (key === "30d") return lastDays(30);
  if (key === "yesterday") return { key, days: 1, from: istDayStart(1), to: istDayStart(0), prevFrom: istDayStart(8), prevTo: istDayStart(7) };
  if (key === "month" || key === "lastMonth") {
    const ago = key === "month" ? 0 : 1;
    const from = istMonthStart(ago, now);
    const to = key === "month" ? now : istMonthStart(0, now);
    const prevFrom = istMonthStart(ago + 1, now);
    // The 1st up to this time of this day, last month (or all of it, if last month was shorter)
    const prevTo = key === "month" ? new Date(Math.min(prevFrom.getTime() + (now.getTime() - from.getTime()), from.getTime())) : from;
    return { key, from, to, prevFrom, prevTo, days: Math.ceil((to.getTime() - from.getTime()) / DAY_MS) };
  }
  return { key: "today", days: 1, from: istDayStart(0), to: now, prevFrom: istDayStart(7), prevTo: back(7) };
}
