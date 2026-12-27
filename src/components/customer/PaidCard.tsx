"use client";

import { useState } from "react";
import { CircleCheckBig, Frown, Meh, Smile } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/i18n/client";
import { send } from "@/lib/send";
import { cn } from "@/lib/utils";

const FACES = [
  { Icon: Frown, on: "bg-destructive text-white", off: "text-destructive-strong" },
  { Icon: Meh, on: "bg-marigold text-navy", off: "text-warning" },
  { Icon: Smile, on: "bg-success text-white", off: "text-success" },
];

/** After the bill is paid: thank you, and how was the food. The tap on a face is the rating; words are extra. */
export function PaidCard({ slug, token, canRate }: { slug: string; token: string; canRate: boolean }) {
  const t = useT().customer;
  // Once rated, the server stops offering it; keep the comment box open on this visit
  const [asking] = useState(canRate);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  // If saving fails (rated too late, no internet) there is nothing the guest can do about it
  const save = (value: number, text = "") => send("/api/public/feedback", { slug, token, rating: value, comment: text }).catch(() => {});

  return (
    <section className="rounded-[22px] border border-white/70 bg-card p-5 shadow-panel">
      <p className="flex items-center gap-3 text-xl leading-snug font-semibold tracking-[-0.02em] text-foreground">
        <span aria-hidden className="spice spice-patta inline-flex size-12 shrink-0 items-center justify-center rounded-lg">
          <CircleCheckBig className="size-6" />
        </span>
        {t.paidTitle}
      </p>

      {asking && !done && (
        <div className="mt-5">
          <p className="text-[17px] font-medium text-foreground">{t.rateQ}</p>
          <div role="group" aria-label={t.rateQ} className="mt-3 grid grid-cols-3 gap-2.5">
            {FACES.map(({ Icon, on, off }, i) => {
              const picked = rating === i + 1;
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={picked}
                  onClick={() => {
                    setRating(i + 1);
                    void save(i + 1);
                  }}
                  className={cn(
                    "flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-xl px-2 text-[15px] leading-tight font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
                    picked ? on : cn("bg-muted", off)
                  )}
                >
                  <Icon aria-hidden className="size-8" />
                  {t.rate[i]}
                </button>
              );
            })}
          </div>
          {rating && (
            <form
              className="mt-3 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                await save(rating, comment);
                setDone(true);
              }}
            >
              <Textarea aria-label={t.commentPlaceholder} placeholder={t.commentPlaceholder} value={comment} maxLength={500} onChange={(e) => setComment(e.target.value)} className="resize-none" />
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {t.send}
              </Button>
            </form>
          )}
        </div>
      )}
      {done && <p className="mt-3 text-[17px] text-[#55575e]">{t.thanks}</p>}
    </section>
  );
}
