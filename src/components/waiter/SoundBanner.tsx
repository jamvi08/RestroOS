"use client";

import { useState } from "react";
import { BellRing, ChevronRight } from "lucide-react";
import { isSoundOn, turnOnSound } from "@/lib/alert-sound";
import { useT } from "@/i18n/client";

/** Shown until the waiter taps once to allow alert sounds (a browser rule). */
export function SoundBanner() {
  const [on, setOn] = useState(() => (typeof window !== "undefined" ? isSoundOn() : false));
  const t = useT();
  if (on) return null;

  return (
    <button
      type="button"
      onClick={async () => setOn(await turnOnSound())}
      className="spice spice-haldi flex w-full items-center gap-3.5 rounded-xl p-4 text-left shadow-panel outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
    >
      <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg bg-navy text-marigold">
        <BellRing className="size-[22px]" />
      </span>
      <span className="min-w-0 flex-1 text-lg leading-snug font-semibold">{t.waiter.startShift}</span>
      <ChevronRight className="size-5 shrink-0" />
    </button>
  );
}
