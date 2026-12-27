/**
 * What a normal day looks like: average sales in each hour (0–23, IST) on this
 * weekday, over the last four weeks the restaurant was open.
 */
export type Usual = { day: number; byHour: number[] };

/** How much of that a usual day has made by this minute. */
export function usualByNow(usual: Usual, hour: number, minute: number) {
  return usual.byHour.slice(0, hour).reduce((a, b) => a + b, 0) + usual.byHour[hour] * (minute / 60);
}
