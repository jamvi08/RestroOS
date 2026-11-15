"use client";

import { createContext, useContext } from "react";
import { dict } from "./index";
import type { Lang } from "./langs";

// Kept apart from client.tsx so UI pieces (like the dialog) can read the language without an import loop
export const LangContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({ lang: "en", setLang: () => {} });

export const useLang = () => useContext(LangContext);
export const useT = () => dict(useContext(LangContext).lang);
