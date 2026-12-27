/** Small line drawings for the coloured tiles. Decoration only: the number beside them says it all. */
import { cn } from "@/lib/utils";

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Real sales over the period, smoothed enough to read as one line. */
export function SparkArt({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2 || !values.some((v) => v > 0)) return null;
  const max = Math.max(...values);
  const pts = values.map((v, i) => [4 + (i / (values.length - 1)) * 212, 74 - (v / max) * 64] as const);
  const d = pts
    .map(([x, y], i) => {
      if (i === 0) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1];
      const mx = ((px + x) / 2).toFixed(1);
      return `C${mx} ${py.toFixed(1)} ${mx} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join("");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox="0 0 224 80" className={cn("h-20 w-auto overflow-visible", className)} aria-hidden>
      <path d={`${d}L${lx} 80L4 80Z`} fill="currentColor" opacity=".13" />
      <path d={d} {...line} strokeWidth="3" pathLength={1} strokeDasharray="1" className="[animation:draw_1.4s_.35s_cubic-bezier(.16,1,.3,1)_backwards]" />
      <circle cx={lx} cy={ly} r="5" fill="currentColor" />
      <circle cx={lx} cy={ly} r="5" fill="currentColor" className="origin-center [animation:ping-soft_2.4s_1.6s_ease-out_infinite] [transform-box:fill-box]" />
    </svg>
  );
}

/** Share of a whole, 0–100. */
export function RingArt({ pct, className }: { pct: number; className?: string }) {
  const c = 2 * Math.PI * 30;
  return (
    <svg viewBox="0 0 76 76" className={cn("size-[74px] -rotate-90", className)} aria-hidden>
      <circle cx="38" cy="38" r="30" {...line} strokeWidth="7" opacity=".24" />
      <circle cx="38" cy="38" r="30" {...line} strokeWidth="7" strokeDasharray={`${(Math.min(100, Math.max(0, pct)) / 100) * c} ${c}`} opacity={pct > 0 ? 1 : 0} />
    </svg>
  );
}

/** Good, okay and bad ratings as three stacks that add up to everyone who rated. */
export function MoodArt({ good, okay, bad, className }: { good: number; okay: number; bad: number; className?: string }) {
  const max = Math.max(1, good, okay, bad);
  const mouths = ["M-6 3Q0 9 6 3", "M-6 5H6", "M-6 7Q0 1 6 7"];
  return (
    <svg viewBox="0 0 132 84" className={cn("h-20 w-auto", className)} aria-hidden>
      {[good, okay, bad].map((n, i) => {
        const h = Math.max(4, (n / max) * 44);
        return (
          <g key={i} transform={`translate(${22 + i * 44} 0)`}>
            <rect x="-13" y={48 - h} width="26" height={h} rx="5" fill="currentColor" opacity={[1, 0.62, 0.36][i]} />
            <g transform="translate(0 68)">
              <circle r="12" {...line} strokeWidth="2" />
              <path d={mouths[i]} {...line} strokeWidth="2" transform="scale(.8) translate(0 -1)" />
              <circle cx="-4" cy="-3" r="1.5" fill="currentColor" />
              <circle cx="4" cy="-3" r="1.5" fill="currentColor" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

const Motif = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <svg viewBox="0 0 96 80" className={cn("h-[74px] w-auto overflow-visible", className)} aria-hidden {...line}>
    {children}
  </svg>
);

/** A bill off the printer */
export const ReceiptArt = ({ className }: { className?: string }) => (
  <Motif className={className}>
    <path d="M26 8h44v62l-7.3-6-7.4 6-7.3-6-7.3 6-7.4-6-7.3 6z" />
    <path d="M35 22h26M35 32h17M35 42h26" opacity=".65" />
    <path d="M35 52h7M54 52h7" />
  </Motif>
);

/** A thali with steam coming off it */
export const ThaliArt = ({ className }: { className?: string }) => (
  <Motif className={className}>
    <ellipse cx="48" cy="56" rx="40" ry="17" />
    <ellipse cx="48" cy="54" rx="31" ry="11.5" opacity=".5" />
    <ellipse cx="34" cy="52" rx="8" ry="4.6" />
    <ellipse cx="53" cy="49" rx="8" ry="4.6" />
    <path d="M58 59q8-6 14 0-6 5-14 0z" />
    <path d="M38 34q-5-6 0-12t0-12" className="[animation:steam_3.2s_ease-in-out_infinite]" />
    <path d="M54 31q-5-6 0-12t0-12" className="[animation:steam_3.2s_.8s_ease-in-out_infinite]" />
  </Motif>
);

/** A table with a clock over it */
export const TableClockArt = ({ className }: { className?: string }) => (
  <Motif className={className}>
    <circle cx="48" cy="24" r="19" />
    <path d="M48 13v11l8 5" />
    <path d="M14 52h68M24 52v22M72 52v22" />
    <path d="M36 52v-3M60 52v-3" opacity=".6" />
  </Motif>
);

/** A chilli: something to watch */
export const ChilliArt = ({ className }: { className?: string }) => (
  <Motif className={className}>
    <path d="M64 22c10 2 14 10 10 20-6 15-26 25-52 26 18-5 27-15 30-28 2-10 5-17 12-18z" />
    <path d="M64 22c0-6 3-11 9-13M57 25c2-5 9-7 14-1" />
    <path d="M66 32c1 6-2 12-6 16" opacity=".6" />
  </Motif>
);

/** Two plates and a runner between them */
export const PlatesArt = ({ className }: { className?: string }) => (
  <Motif className={className}>
    <circle cx="30" cy="42" r="22" />
    <circle cx="30" cy="42" r="13" opacity=".55" />
    <path d="M66 18v18a7 7 0 0 0 14 0V18M73 18v48" />
  </Motif>
);
