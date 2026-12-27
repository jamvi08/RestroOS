/** The states a restaurant can be in on the super admin's page. No database code here: the browser uses it too. */

/** Days without an order before someone should ask why. Longer than a weekly holiday. */
export const QUIET_DAYS = 3;
/** Fewer orders than this share of the usual week counts as slowing down. */
export const SLOW_SHARE = 0.6;

export type Health = "WAITING" | "LIVE" | "SLOWING" | "QUIET" | "SETUP" | "BLOCKED";

export type PlatformRestaurant = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  createdAt: string;
  ownerName: string | null;
  ownerEmail: string | null;
  health: Health;
  lastOrderAt: string | null;
  /** Days since the last order, or since signing up if there was none: 0 is today */
  quietDays: number;
  orders: number;
  sales: number;
  salesBefore: number;
  /** Orders in the last 7 days against an average week of the 4 before */
  week: number;
  usualWeek: number;
  /** Orders a day, oldest first, 14 days up to today */
  daily: number[];
  dishes: number;
  tables: number;
  waiters: number;
};

/** Someone should ring these owners: orders stopped or dropped, or they never got going. */
export const needsCall = (r: PlatformRestaurant) => r.health === "QUIET" || r.health === "SLOWING" || (r.health === "SETUP" && r.quietDays >= QUIET_DAYS);
