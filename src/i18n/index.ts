import { en, type Dict } from "./en";
import { hi } from "./hi";
import { mr } from "./mr";
import { hinglish } from "./hinglish";
import type { Lang } from "./langs";

export * from "./langs";
export type { Dict };

const DICTS: Record<Lang, Dict> = { en, hi, mr, hinglish };

/** The word list for a language. */
export const dict = (lang: Lang): Dict => DICTS[lang];
