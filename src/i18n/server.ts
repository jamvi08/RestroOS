import { cookies } from "next/headers";
import { dict } from "./index";
import { DEFAULT_LANG, isLang, LANG_COOKIE, PICKED_COOKIE, type Lang } from "./langs";

/**
 * Which language to show: the person's own pick, else the restaurant's default,
 * else what this phone showed last, else English.
 */
export async function resolveLang(restaurantDefault?: string | null): Promise<Lang> {
  const jar = await cookies();
  const lang = jar.get(LANG_COOKIE)?.value;
  if (jar.get(PICKED_COOKIE)?.value === "1" && isLang(lang)) return lang;
  if (isLang(restaurantDefault)) return restaurantDefault;
  return isLang(lang) ? lang : DEFAULT_LANG;
}

/** Word list for an API reply: the same language the calling screen shows. */
export async function apiT() {
  return dict(await resolveLang());
}

type Dict = ReturnType<typeof dict>;
/** Keys of the plain-text server messages (not the ones that take a number or name). */
type ErrKey = { [K in keyof Dict["err"]]: Dict["err"][K] extends string ? K : never }[keyof Dict["err"]];

/** A server message in the calling screen's language. */
export async function errMsg(key: ErrKey) {
  return (await apiT()).err[key];
}
