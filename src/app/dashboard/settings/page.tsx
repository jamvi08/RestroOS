import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { requireManagerPage } from "@/lib/dashboard-session";
import { isLang } from "@/i18n";
import { SettingsForm } from "@/components/dashboard/SettingsForm";

export default async function SettingsPage() {
  const [{ restaurantId }, session] = await Promise.all([requireManagerPage(), getServerSession(authOptions)]);
  const [restaurant, user] = await Promise.all([
    prisma.restaurants.findUniqueOrThrow({
      where: { id: restaurantId },
      select: { name: true, phone: true, address: true, logo: true, taxRate: true, customerOtp: true, defaultLang: true },
    }),
    prisma.users.findUnique({ where: { id: session?.user?.id ?? "" }, select: { name: true } }),
  ]);

  return (
    <SettingsForm
      profile={{
        name: restaurant.name,
        ownerName: user?.name ?? "",
        phone: restaurant.phone ?? "",
        address: restaurant.address ?? "",
        logoUrl: restaurant.logo ?? "",
        taxRate: restaurant.taxRate,
        customerOtp: restaurant.customerOtp,
        defaultLang: isLang(restaurant.defaultLang) ? restaurant.defaultLang : "en",
      }}
    />
  );
}
