import Link from "next/link";
import { cn } from "@/lib/utils";

// A masala dabba seen from above: chilli, turmeric, coriander, cumin, kokum and
// orange lentils around the mustard seeds. Same drawing as src/app/icon.svg.
const BOWLS = [
  [20, 11.7, "#c9432f"],
  [27.2, 15.85, "#efb32a"],
  [27.2, 24.15, "#3f7d5c"],
  [20, 28.3, "#96602f"],
  [12.8, 24.15, "#864072"],
  [12.8, 15.85, "#e07f22"],
  [20, 20, "#14172b"],
] as const;

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9 shrink-0", className)} aria-hidden>
      <rect width="40" height="40" rx="11.5" fill="#2c3a8c" />
      <circle cx="20" cy="20" r="14.6" fill="#fdfcfa" />
      {BOWLS.map(([cx, cy, fill]) => (
        <circle key={fill} cx={cx} cy={cy} r="3.55" fill={fill} />
      ))}
    </svg>
  );
}

export function Logo({ href = "/", className, onDark = false }: { href?: string; className?: string; onDark?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40", className)}>
      <LogoMark />
      <span className={cn("text-[21px] font-semibold tracking-[-0.03em]", onDark ? "text-white" : "text-foreground")}>RestroOS</span>
    </Link>
  );
}
