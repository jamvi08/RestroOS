"use client";

import { createContext, useContext, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { usePoll } from "@/lib/use-poll";
import type { Pulse } from "@/lib/pulse";
import type { Usual } from "@/lib/usual";

const PULSE_MS = 20_000;
const REFRESH_MS = 60_000;

type Value = { pulse: Pulse; offline: boolean; usual: Usual | null; currency: string };
const PulseContext = createContext<Value | null>(null);

/** Keeps one live picture of the restaurant for the whole panel: badges, bell, floor, today's money. */
export function PulseProvider({ initial, usual, currency, children }: { initial: Pulse; usual: Usual | null; currency: string; children: React.ReactNode }) {
  const { data, error } = usePoll<Pulse>("/api/dashboard/pulse", PULSE_MS, initial);
  return <PulseContext.Provider value={{ pulse: data ?? initial, offline: error !== null, usual, currency }}>{children}</PulseContext.Provider>;
}

export function usePulse() {
  const value = useContext(PulseContext);
  if (!value) throw new Error("usePulse needs PulseProvider");
  return value;
}

/** Put on a page whose numbers come from the server: reloads them when a new order or bill comes in, at most once a minute. */
export function RefreshOnActivity() {
  const { pulse } = usePulse();
  const router = useRouter();
  const mark = `${pulse.today.orders}|${pulse.today.bills}`;
  const shown = useRef({ mark, at: 0 });

  useEffect(() => {
    if (shown.current.at === 0) shown.current.at = Date.now();
    if (shown.current.mark === mark) return;
    const wait = Math.max(0, shown.current.at + REFRESH_MS - Date.now());
    const timer = setTimeout(() => {
      shown.current = { mark, at: Date.now() };
      router.refresh();
    }, wait);
    return () => clearTimeout(timer);
  }, [mark, router]);

  return null;
}
