"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

/** Navy bar across the top of the super admin's page. */
export function AdminHeader({ name }: { name: string }) {
  return (
    <header className="flex h-[68px] items-center gap-3 rounded-[22px] bg-navy pr-3 pl-4 text-white shadow-float md:pl-5">
      <Logo href="/admin" onDark />
      <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-marigold">Admin</span>
      <span className="ml-auto truncate text-[15px] text-[#d3d5e2] max-sm:hidden">{name}</span>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/" })}
        className="inline-flex h-11 shrink-0 items-center gap-2 rounded-[15px] bg-white/10 px-4 text-[15px] font-semibold outline-none max-[419px]:px-3 hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-marigold/70 max-sm:ml-auto"
      >
        <LogOut aria-hidden className="size-[18px]" /> <span className="max-[419px]:sr-only">Log out</span>
      </button>
    </header>
  );
}
