import { DATE_LOCALE, type Lang } from "@/i18n/langs";

/**
 * Restaurants are in India and the server runs in UTC, so "today" and
 * "8 pm" are worked out in IST (UTC+5:30, no daylight saving).
 */
export const TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 330 * 60 * 1000;

/** Midnight IST at the start of today, or `daysAgo` days before. */
export function istDayStart(daysAgo = 0) {
  const nowIst = new Date(Date.now() + IST_OFFSET_MS);
  return new Date(Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() - daysAgo) - IST_OFFSET_MS);
}

/** 0–23 hour of the day in IST. */
export const istHour = (d: Date) => new Date(d.getTime() + IST_OFFSET_MS).getUTCHours();

/** 0–59 minutes past the hour in IST. */
export const istMinute = (d: Date) => new Date(d.getTime() + IST_OFFSET_MS).getUTCMinutes();

/** "2026-10-21" in IST, for grouping by day. */
export const istDateKey = (d: Date) => new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

/** "8:45 pm" */
export const formatTime = (d: Date, lang: Lang = "en") =>
  d.toLocaleTimeString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });

/** "Tue 21 Oct" */
export const formatDay = (d: Date, lang: Lang = "en") =>
  d.toLocaleDateString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short" });

/** "Tue" */
export const formatWeekday = (d: Date, lang: Lang = "en") =>
  d.toLocaleDateString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, weekday: "short" });

/** "Tuesday" */
export const formatWeekdayLong = (d: Date, lang: Lang = "en") =>
  d.toLocaleDateString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, weekday: "long" });

/** "Tuesday, 21 October" */
export const formatDayLong = (d: Date, lang: Lang = "en") =>
  d.toLocaleDateString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long" });

/** "21 Oct" */
export const formatDayMonth = (d: Date, lang: Lang = "en") =>
  d.toLocaleDateString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, day: "numeric", month: "short" });

/** "Tuesday, 21 October" for one day, "15 Oct – 21 Oct" for several. `to` is exclusive. */
export const formatSpan = (from: Date, to: Date, lang: Lang = "en") => {
  const last = new Date(to.getTime() - 1);
  return istDateKey(from) === istDateKey(last) ? formatDayLong(from, lang) : `${formatDayMonth(from, lang)} – ${formatDayMonth(last, lang)}`;
};

/** "21 Oct 2026, 8:45 pm" */
export const formatDateTime = (d: Date, lang: Lang = "en") =>
  d.toLocaleString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** "8 pm" for an IST hour 0–23 */
export const formatHour = (h: number, lang: Lang = "en") =>
  new Date(Date.UTC(2026, 0, 1, h) - IST_OFFSET_MS).toLocaleTimeString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, hour: "numeric" });
