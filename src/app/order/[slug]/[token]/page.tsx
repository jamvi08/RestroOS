import { cache } from "react";
import type { Metadata } from "next";
import { QrCode } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { MenuDisplay } from "@/components/customer/MenuDisplay";
import { LangProvider } from "@/i18n/client";
import { resolveLang } from "@/i18n/server";
import { dict } from "@/i18n";
import prisma from "@/lib/prisma";

type Props = { params: Promise<{ slug: string; token: string }> };

// Never trust ids from the browser: everything is looked up from the unguessable QR token,
// and the token must belong to the restaurant in the address
const findTable = cache((slug: string, token: string) =>
  prisma.tables.findFirst({
    where: { qrCodeToken: token, isActive: true, restaurants: { slug, isActive: true, status: "APPROVED" } },
    select: {
      tableNumber: true,
      restaurants: { select: { id: true, name: true, logo: true, currency: true, taxRate: true, customerOtp: true, defaultLang: true } },
    },
  })
);

/** The guest's browser tab carries the restaurant's name, not ours. A table link is private: keep it out of search. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, token } = await params;
  const table = await findTable(slug, token);
  return { ...(table && { title: table.restaurants.name }), robots: { index: false, follow: false } };
}

export default async function CustomerOrderPage({ params }: Props) {
  const { slug, token } = await params;
  const table = await findTable(slug, token);

  if (!table) {
    const t = dict(await resolveLang());
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
        <span aria-hidden className="spice spice-haldi inline-flex size-20 items-center justify-center rounded-2xl">
          <QrCode className="size-9" />
        </span>
        <p className="mt-6 max-w-xs text-xl leading-snug font-semibold tracking-[-0.02em] text-foreground">{t.err.qrInvalid}</p>
        <LogoMark className="mt-14 size-8 opacity-80" />
      </div>
    );
  }

  const { id: restaurantId, defaultLang, ...restaurant } = table.restaurants;
  const [categories, menuItems, lang] = await Promise.all([
    prisma.categories.findMany({ where: { restaurantId, isActive: true }, orderBy: { displayOrder: "asc" }, select: { id: true, name: true } }),
    prisma.menu_items.findMany({
      where: { restaurantId, isActive: true },
      orderBy: { displayOrder: "asc" },
      select: { id: true, categoryId: true, name: true, description: true, price: true, imageUrl: true, isAvailable: true, isVeg: true, isSpicy: true, isBestseller: true },
    }),
    // The guest's language, or the restaurant's default
    resolveLang(defaultLang),
  ]);

  return (
    <LangProvider lang={lang}>
      <MenuDisplay restaurant={restaurant} slug={slug} token={token} tableNumber={table.tableNumber} categories={categories} menuItems={menuItems} />
    </LangProvider>
  );
}
