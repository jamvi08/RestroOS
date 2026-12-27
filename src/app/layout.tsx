import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { NextAuthProvider } from "@/components/providers";
import { LangProvider } from "@/i18n/client";
import { resolveLang } from "@/i18n/server";
import { HTML_LANG } from "@/i18n";

// latin-ext carries the ₹ sign
const schibsted = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-schibsted" });
const plex = IBM_Plex_Mono({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-plex" });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-devanagari" });

export const metadata: Metadata = {
  title: "RestroOS",
  description: "QR ordering, waiter app and live sales for restaurants, cafés and dhabas",
};

export const viewport: Viewport = {
  themeColor: "#efe9df",
  // Sheets with a phone-number field stay above the keyboard on Android
  interactiveWidget: "resizes-content",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Restaurant screens (menu, waiter, dashboard) wrap their own LangProvider with the restaurant's default
  const lang = await resolveLang();
  return (
    <html lang={HTML_LANG[lang]} className={`${schibsted.variable} ${plex.variable} ${devanagari.variable}`}>
      <body>
        <NextAuthProvider>
          <LangProvider lang={lang} track={false}>
            {children}
          </LangProvider>
        </NextAuthProvider>
      </body>
    </html>
  );
}
