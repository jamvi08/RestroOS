import type { Metadata } from "next";
import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminRestaurants } from "@/components/admin/AdminRestaurants";
import { ADMIN_VIEWS, type AdminView } from "@/components/admin/views";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SparkArt } from "@/components/spice/art";
import { pctChange, SpiceTile } from "@/components/spice/SpiceTile";
import { authOptions } from "@/lib/auth";
import { formatDayLong } from "@/lib/dates";
import { getPlatform } from "@/lib/platform";
import { needsCall } from "@/lib/platform-health";
import prisma from "@/lib/prisma";
import { commas, dotMoney, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "RestroOS admin", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login");
  }

  const admin = await prisma.users.findUnique({
    where: { id: session.user.id },
    select: { role: true, name: true, isActive: true },
  });
  if (admin?.role !== "SUPERADMIN" || !admin.isActive) {
    redirect("/dashboard");
  }

  const [data, { show }] = await Promise.all([getPlatform(), searchParams]);
  const view = ADMIN_VIEWS.find((v) => v === show) ?? ("all" satisfies AdminView);
  const open = data.list.filter((r) => r.health !== "WAITING" && r.health !== "BLOCKED");
  const ordering = open.filter((r) => r.week > 0).length;
  const calls = data.list.filter(needsCall).length;

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[1320px] space-y-7 px-3 pt-3 pb-16 md:space-y-9 md:px-6 md:pt-4">
      <AdminHeader name={admin.name} />
      <PageHeader title="Restaurants" description={`${formatDayLong(new Date())} · ${data.joined} joined in 30 days`} />

      <section aria-label="Last 30 days" className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <SpiceTile
          i={0}
          spice="neel"
          label="Orders, 30 days"
          value={commas(data.orders)}
          delta={pctChange(data.orders, data.ordersBefore)}
          versus="against the 30 days before"
          art={<SparkArt values={data.daily} className="max-md:h-10" />}
        />
        <SpiceTile
          i={1}
          spice="haldi"
          label="Restaurant sales, 30 days"
          value={dotMoney(data.sales)}
          spoken={formatPrice(Math.round(data.sales))}
          delta={pctChange(data.sales, data.salesBefore)}
          versus="against the 30 days before"
        />
        <SpiceTile i={2} spice="patta" label="Took orders this week" value={`${ordering}`} unit={`of ${open.length} open`} href="/admin?show=live#list" />
        <SpiceTile i={3} spice={calls > 0 ? "mirchi" : "kaala"} label="Need a call" value={`${calls}`} hint={calls > 0 ? "Orders stopped, dropped or never started" : "Everyone is doing fine"} href="/admin?show=call#list" />
      </section>

      <AdminRestaurants restaurants={data.list} view={view} />
    </div>
  );
}
