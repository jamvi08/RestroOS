"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, QrCode, Settings, LogOut, Users, ClipboardList, Receipt, TrendingUp, Contact } from "lucide-react";
import { signOut } from "next-auth/react";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { LangPicker, useT } from "@/i18n/client";
import type { Dict } from "@/i18n";

// `tab`: shown in the phone's bottom bar (5 max). The rest are on the Home page's Manage grid.
const navigation = (n: Dict["nav"]) => [
  { name: n.home, href: "/dashboard", icon: Home, tab: true },
  { name: n.live, short: n.liveShort, href: "/dashboard/orders", icon: ClipboardList, tab: true },
  { name: n.bills, href: "/dashboard/bills", icon: Receipt, tab: true },
  { name: n.sales, href: "/dashboard/sales", icon: TrendingUp, tab: true },
  { name: n.menu, href: "/dashboard/menu", icon: BookOpen, tab: true },
  { name: n.customers, href: "/dashboard/customers", icon: Contact },
  { name: n.tables, short: n.tablesShort, href: "/dashboard/tables", icon: QrCode },
  { name: n.staff, href: "/dashboard/staff", icon: Users },
  { name: n.settings, href: "/dashboard/settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useT();
  const nav = navigation(t.nav);
  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Sidebar (tablet & desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Logo href="/dashboard" />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {nav.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-12 items-center gap-3 rounded-xl px-3 text-base font-semibold transition-colors",
                  active ? "bg-primary-soft text-primary-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className={cn("size-5", active ? "text-primary" : "text-muted-foreground")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border p-3">
          <LangPicker className="w-full justify-center" />
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-base font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="size-5" />
            {t.common.logout}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-card px-4 md:hidden">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1">
            <LangPicker compact />
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              aria-label={t.common.logout}
              className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <LogOut className="size-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 pb-24 md:pb-0">{children}</main>

        {/* Mobile bottom tabs */}
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
          {nav.filter((item) => item.tab).map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <span className={cn("inline-flex h-7 w-12 items-center justify-center rounded-full", active && "bg-primary-soft")}>
                  <item.icon className="size-5" />
                </span>
                {item.short ?? item.name}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
