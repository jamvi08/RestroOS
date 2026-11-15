// Safe to import anywhere (server, client, API routes).
export const LANGS = ["en", "hi", "mr", "hinglish"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";

/** Each language written in its own script, for the picker. Never translated. */
export const LANG_NAMES: Record<Lang, string> = { en: "English", hi: "हिंदी", mr: "मराठी", hinglish: "Hinglish" };

/** For <html lang>: Hinglish is Hindi written in English letters. */
export const HTML_LANG: Record<Lang, string> = { en: "en-IN", hi: "hi", mr: "mr", hinglish: "hi-Latn" };

/** Dates in the language, digits always 0–9 (Marathi would otherwise use ०–९). */
export const DATE_LOCALE: Record<Lang, string> = {
  en: "en-IN",
  hi: "hi-IN-u-nu-latn",
  mr: "mr-IN-u-nu-latn",
  hinglish: "en-IN",
};

export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as readonly string[]).includes(v);

/** What this phone is showing right now (kept in step by the page, so API messages match). */
export const LANG_COOKIE = "lang";
/** Set once the person picks a language themselves; then it beats the restaurant's default. */
export const PICKED_COOKIE = "lang_picked";
