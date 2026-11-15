import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { NextAuthProvider } from "@/components/providers";
import { LangProvider } from "@/i18n/client";
import { resolveLang } from "@/i18n/server";
import { HTML_LANG } from "@/i18n";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  title: "RestroOS",
  description: "QR table ordering for restaurants, cafés and dhabas",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Restaurant screens (menu, waiter, dashboard) wrap their own LangProvider with the restaurant's default
  const lang = await resolveLang();
  return (
    <html lang={HTML_LANG[lang]} className={`${inter.variable} ${devanagari.variable}`}>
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
