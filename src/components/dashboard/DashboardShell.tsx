"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Popover } from "@base-ui/react/popover";
import { Menu } from "@base-ui/react/menu";
import {
  Bell,
  BookOpen,
  ChartNoAxesColumn,
  ClipboardList,
  Contact,
  Ellipsis,
  House,
  Languages,
  LogOut,
  QrCode,
  ReceiptIndianRupee,
  Search,
  Settings,
  Smile,
  TabletSmartphone,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AlertRow } from "@/components/dashboard/alerts";
import { PulseProvider, usePulse } from "@/components/dashboard/PulseProvider";
import { SearchDialog } from "@/components/dashboard/SearchDialog";
import { LangDialog, useLang, useT } from "@/i18n/client";
import { DATE_LOCALE, LANG_NAMES } from "@/i18n/langs";
import { formatWeekdayLong, TIME_ZONE } from "@/lib/dates";
import type { Usual } from "@/lib/usual";
import type { Pulse } from "@/lib/pulse";
import { cn, formatPrice } from "@/lib/utils";

type NavItem = { name: string; short?: string; href: string; icon: LucideIcon; badge?: number };
export type ShellRestaurant = { name: string; logo: string | null; currency: string };

/** Everything in the panel, in three groups: what's on now, how business is, what to set up. */
function useNav() {
  const n = useT().nav;
  const { pulse } = usePulse();
  const home: NavItem = { name: n.home, href: "/dashboard", icon: House };
  const live: NavItem = { name: n.live, short: n.liveShort, href: "/dashboard/orders", icon: ClipboardList, badge: pulse.newOrders.count + pulse.calls.count };
  const bills: NavItem = { name: n.bills, href: "/dashboard/bills", icon: ReceiptIndianRupee };
  const sales: NavItem = { name: n.sales, href: "/dashboard/sales", icon: ChartNoAxesColumn };
  const settings: NavItem = { name: n.settings, href: "/dashboard/settings", icon: Settings };
  const groups: { title: string; items: NavItem[] }[] = [
    { title: n.groupToday, items: [home, live, bills] },
    {
      title: n.groupBusiness,
      items: [sales, { name: n.customers, href: "/dashboard/customers", icon: Contact }, { name: n.reviews, href: "/dashboard/reviews", icon: Smile }],
    },
    {
      title: n.groupSetup,
      items: [
        { name: n.menu, href: "/dashboard/menu", icon: BookOpen },
        { name: n.tables, href: "/dashboard/tables", icon: QrCode },
        { name: n.staff, href: "/dashboard/staff", icon: Users },
      ],
    },
  ];
  // Phone: four in the bar, the rest one tap away under "More"
  const bar = [home, live, bills, sales];
  const all = [...groups.flatMap((g) => g.items), settings];
  return { groups, settings, bar, more: all.filter((x) => !bar.includes(x)), all };
}

const isActive = (pathname: string, href: string) => (href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

function RestaurantMark({ restaurant, className }: { restaurant: ShellRestaurant; className?: string }) {
  return (
    <span className={cn("inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-marigold text-[13px] font-bold text-navy", className)}>
      {restaurant.logo ? <img src={restaurant.logo} alt="" className="size-full object-cover" /> : initials(restaurant.name)}
    </span>
  );
}
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => [...w][0] ?? "")
    .join("")
    .toUpperCase();

function Sidebar({ restaurant }: { restaurant: ShellRestaurant }) {
  const pathname = usePathname();
  const t = useT();
  const { pulse } = usePulse();
  const { groups, settings } = useNav();
  const busy = pulse.floor.filter((x) => x.state !== "FREE").length;

  const link = (item: NavItem) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-10 items-center gap-3 rounded-[12px] short:h-9 px-3.5 text-[15px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-marigold/70",
          active ? "bg-white/10 font-medium text-white" : "text-[#a9abbd] hover:bg-white/5 hover:text-white"
        )}
      >
        {active && <span aria-hidden className="absolute top-2.5 bottom-2.5 -left-4 w-1 rounded-r-full bg-marigold shadow-[0_0_14px_1px_rgb(247_201_72/0.75)]" />}
        <item.icon className="size-[18px] shrink-0" />
        <span className="min-w-0 flex-1 truncate">{item.name}</span>
        {!!item.badge && <span className="num rounded-[7px] bg-marigold px-1.5 text-xs leading-5 font-semibold text-navy">{item.badge}</span>}
      </Link>
    );
  };

  return (
    <aside className="fixed inset-y-3 left-3 z-30 hidden w-[252px] flex-col overflow-hidden rounded-2xl bg-navy px-4 pt-6 pb-3 text-white shadow-float lg:flex">
      <Logo href="/dashboard" onDark className="px-3" />
      <div className="mt-5 flex items-center gap-3 rounded-lg border border-white/12 bg-white/6 p-2.5">
        <RestaurantMark restaurant={restaurant} />
        <span className="min-w-0">
          <span className="block truncate text-[15px] leading-tight font-medium">{restaurant.name}</span>
          <span className="mt-0.5 block truncate text-[13px] text-[#a9abbd]">{t.dash.home.floorSub(busy, pulse.floor.length)}</span>
        </span>
      </div>

      <nav className="hide-scrollbar -mx-4 mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
        {groups.map((g) => (
          <div key={g.title} className="space-y-0.5">
            <p className="px-3.5 pb-1 text-[13px] text-[#8d8fa6] short:sr-only">{g.title}</p>
            {g.items.map(link)}
          </div>
        ))}
      </nav>

      <TodayCard />
      <div className="mt-2 border-t border-white/10 pt-2">{link(settings)}</div>
    </aside>
  );
}

const PIPS = 16;

/** Today's sales against a usual day like today, filling up as the day goes. */
function TodayCard() {
  const t = useT();
  const { lang } = useLang();
  const { pulse, usual, currency } = usePulse();
  const money = (n: number) => formatPrice(Math.round(n), currency);
  const filled = usual && usual.day > 0 ? Math.min(PIPS, Math.round((pulse.today.sales / usual.day) * PIPS)) : 0;
  return (
    <Link href="/dashboard/sales" className="spice spice-neel mt-3 hidden rounded-xl p-4 text-white outline-none focus-visible:ring-2 focus-visible:ring-marigold/70 [@media(min-height:880px)]:block">
      <span className="eyebrow block text-white/85">{t.panel.todaySoFar}</span>
      <span className="mt-1 block text-[27px] leading-tight font-semibold tracking-[-0.04em] text-marigold">{money(pulse.today.sales)}</span>
      {usual && (
        <>
          <span className="block text-[13px] text-white/90">{t.panel.usualDay(formatWeekdayLong(new Date(pulse.at), lang), money(usual.day))}</span>
          <span aria-hidden className="mt-2.5 flex gap-[3px]">
            {Array.from({ length: PIPS }, (_, i) => (
              <span key={i} className={cn("h-2 flex-1 rounded-[3px]", i < filled ? "bg-white" : "bg-white/25")} />
            ))}
          </span>
        </>
      )}
    </Link>
  );
}

/** "SUN 27 DEC · 7:05 PM", with a dot that says whether the numbers are live. */
function ClockPill({ startAt }: { startAt: string }) {
  const { lang } = useLang();
  const t = useT();
  const { offline } = usePulse();
  const [now, setNow] = useState(() => new Date(startAt));
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, []);
  const part = (o: Intl.DateTimeFormatOptions) => now.toLocaleString(DATE_LOCALE[lang], { timeZone: TIME_ZONE, ...o });
  return (
    <span className="eyebrow inline-flex h-11 items-center gap-2.5 rounded-full border border-white/70 bg-card/80 px-4 text-[12px] whitespace-nowrap text-[#55575e]" suppressHydrationWarning>
      <span role="img" aria-label={offline ? t.panel.offline : t.panel.live} className={cn("size-2 rounded-full", offline ? "bg-alert" : "bg-go")} />
      {offline ? t.panel.offline : `${part({ weekday: "short" })} ${part({ day: "numeric", month: "short" })} · ${part({ hour: "numeric", minute: "2-digit" })}`}
    </span>
  );
}

const roundButton =
  "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-card text-foreground transition-colors outline-none hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/35";
const popup =
  "z-50 origin-(--transform-origin) rounded-2xl border border-white/70 bg-popover shadow-float outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95";

function AlertBell() {
  const t = useT();
  const { pulse } = usePulse();
  const [open, setOpen] = useState(false);
  const n = pulse.alerts.length;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={roundButton} aria-label={n > 0 ? `${t.panel.needsYou}: ${n}` : t.panel.allGood}>
        <Bell className="size-[19px]" />
        {n > 0 && (
          <span aria-hidden className="absolute -top-1 -right-1 inline-flex h-[21px] min-w-[21px] items-center justify-center rounded-full border-2 border-background bg-destructive px-1 text-[11px] font-bold text-white">
            {n}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={10} collisionPadding={12} className="z-50">
          <Popover.Popup className={cn(popup, "max-h-[min(70dvh,560px)] w-[min(384px,calc(100vw-24px))] overflow-y-auto overscroll-contain p-5")}>
            <Popover.Title className="mb-4 text-lg font-semibold tracking-[-0.015em]">{t.panel.needsYou}</Popover.Title>
            {n === 0 ? (
              <p className="text-[15px] text-muted-foreground">{t.panel.allGood}</p>
            ) : (
              <ul className="divide-y divide-border">
                {pulse.alerts.map((a) => (
                  <AlertRow key={a.id} alert={a} compact onNavigate={() => setOpen(false)} />
                ))}
              </ul>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

const menuItem = "flex h-11 cursor-pointer items-center gap-3 rounded-[11px] px-3 text-[15px] font-medium text-foreground outline-none data-highlighted:bg-muted";

function UserMenu({ userName, restaurantName, compact = false }: { userName: string; restaurantName: string; compact?: boolean }) {
  const t = useT();
  const { lang } = useLang();
  const [langOpen, setLangOpen] = useState(false);
  return (
    <>
      <Menu.Root modal={false}>
        <Menu.Trigger aria-label={t.panel.menu} className="flex shrink-0 items-center gap-3 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/35">
          {!compact && (
            <span className="hidden max-w-44 text-right xl:block">
              <span className="block truncate text-sm leading-tight font-semibold text-foreground">{userName}</span>
              <span className="block truncate text-[13px] text-muted-foreground">{restaurantName}</span>
            </span>
          )}
          <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-white shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--marigold)]">{initials(userName)}</span>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner side="bottom" align="end" sideOffset={12} collisionPadding={12} className="z-50">
            <Menu.Popup className={cn(popup, "w-60 rounded-xl p-1.5")}>
              <Menu.LinkItem closeOnClick render={<Link href="/waiter" />} className={menuItem}>
                <TabletSmartphone className="size-[18px] text-muted-foreground" /> {t.nav.waiterView}
              </Menu.LinkItem>
              <Menu.LinkItem closeOnClick render={<Link href="/dashboard/settings" />} className={menuItem}>
                <Settings className="size-[18px] text-muted-foreground" /> {t.nav.settings}
              </Menu.LinkItem>
              <Menu.Item onClick={() => setLangOpen(true)} className={menuItem}>
                <Languages className="size-[18px] text-muted-foreground" />
                <span className="flex-1">{t.common.language}</span>
                <span className="text-sm text-muted-foreground">{LANG_NAMES[lang]}</span>
              </Menu.Item>
              <Menu.Separator className="mx-3 my-1 h-px bg-border" />
              <Menu.Item onClick={() => signOut({ callbackUrl: "/" })} className={menuItem}>
                <LogOut className="size-[18px] text-muted-foreground" /> {t.common.logout}
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <LangDialog open={langOpen} onOpenChange={setLangOpen} />
    </>
  );
}

function BottomBar() {
  const pathname = usePathname();
  const t = useT();
  const { lang } = useLang();
  const { bar, more } = useNav();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const inMore = more.some((x) => isActive(pathname, x.href));
  const tab = (active: boolean) =>
    cn(
      "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-marigold/70",
      active ? "bg-white/10 text-white [&_svg]:text-marigold" : "text-[#b4b6c6]"
    );
  const tile = "flex min-h-[84px] flex-col justify-between rounded-xl border border-border bg-white p-3.5 text-left text-[15px] font-medium text-foreground outline-none active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/35";

  return (
    <>
      <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex h-[66px] gap-1 rounded-[22px] bg-navy p-1.5 shadow-float lg:hidden">
        {bar.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={tab(active)}>
              <item.icon className="size-5" />
              <span className="max-w-full truncate px-0.5">{item.short ?? item.name}</span>
              {!!item.badge && (
                <span className="absolute top-1 left-1/2 ml-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-marigold px-1 text-[11px] font-bold text-navy">{item.badge}</span>
              )}
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={tab(inMore)}>
          <Ellipsis className="size-5" />
          <span className="max-w-full truncate px-0.5">{t.nav.more}</span>
        </button>
      </nav>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{t.nav.more}</DialogTitle>
          <div className="grid grid-cols-2 gap-2.5">
            {more.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={cn(tile, isActive(pathname, item.href) && "border-primary bg-primary-soft text-primary-strong")}>
                <item.icon className="size-5 text-primary" />
                {item.name}
              </Link>
            ))}
            <Link href="/waiter" onClick={() => setOpen(false)} className={tile}>
              <TabletSmartphone className="size-5 text-primary" />
              {t.nav.waiterView}
            </Link>
            <button
              type="button"
              className={tile}
              onClick={() => {
                setOpen(false);
                setLangOpen(true);
              }}
            >
              <Languages className="size-5 text-primary" />
              {LANG_NAMES[lang]}
            </button>
          </div>
        </DialogContent>
      </Dialog>
      <LangDialog open={langOpen} onOpenChange={setLangOpen} />
    </>
  );
}

function Frame({ restaurant, userName, children }: { restaurant: ShellRestaurant; userName: string; children: React.ReactNode }) {
  const t = useT();
  const { pulse } = usePulse();
  const { all } = useNav();
  const [searching, setSearching] = useState(false);
  const [startAt] = useState(pulse.at);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-dvh">
      <Sidebar restaurant={restaurant} />
      <div className="lg:pl-[264px]">
        {/* Phone and tablet */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2.5 bg-background px-4 md:px-8 lg:hidden">
          <Link href="/dashboard" aria-label={t.nav.home} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/35">
            {restaurant.logo ? <RestaurantMark restaurant={restaurant} /> : <LogoMark />}
            <span className="truncate text-[17px] font-semibold tracking-[-0.02em] text-foreground">{restaurant.name}</span>
          </Link>
          <button type="button" onClick={() => setSearching(true)} aria-label={t.panel.search} className={roundButton}>
            <Search className="size-[19px]" />
          </button>
          <AlertBell />
          <UserMenu compact userName={userName} restaurantName={restaurant.name} />
        </header>

        {/* Computer */}
        <header className="mx-auto hidden max-w-[1280px] items-center gap-3 px-11 pt-7 lg:flex">
          <button
            type="button"
            onClick={() => setSearching(true)}
            className="flex h-11 w-full max-w-[400px] min-w-0 items-center gap-3 rounded-full border border-white/70 bg-card/85 px-4 text-left text-[15px] text-muted-foreground transition-colors outline-none hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/35"
          >
            <Search className="size-[18px] shrink-0" />
            <span className="min-w-0 flex-1 truncate">{t.panel.searchHint}</span>
            <kbd className="num text-xs">⌘K</kbd>
          </button>
          <span className="flex-1" />
          <ClockPill startAt={startAt} />
          <AlertBell />
          <UserMenu userName={userName} restaurantName={restaurant.name} />
        </header>

        <main className="mx-auto w-full max-w-[1280px] px-4 pt-3 pb-32 md:px-8 lg:px-11 lg:pt-9 lg:pb-16">{children}</main>
      </div>
      <BottomBar />
      <SearchDialog open={searching} onOpenChange={setSearching} pages={all} currency={restaurant.currency} />
    </div>
  );
}

export function DashboardShell({
  restaurant,
  userName,
  pulse,
  usual,
  children,
}: {
  restaurant: ShellRestaurant;
  userName: string;
  pulse: Pulse;
  usual: Usual | null;
  children: React.ReactNode;
}) {
  return (
    <PulseProvider initial={pulse} usual={usual} currency={restaurant.currency}>
      <Frame restaurant={restaurant} userName={userName}>
        {children}
      </Frame>
    </PulseProvider>
  );
}
