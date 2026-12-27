import { cn } from "@/lib/utils";

/**
 * Headline numbers printed in dots, like the ticket printer in a kitchen.
 * 5×7 letters, only the characters money, counts and times need.
 */
const GLYPHS: Record<string, string> = {
  "0": "-xxx-/x---x/x---x/x---x/x---x/x---x/-xxx-",
  "1": "-x-/xx-/-x-/-x-/-x-/-x-/xxx",
  "2": "-xxx-/x---x/----x/---x-/--x--/-x---/xxxxx",
  "3": "-xxx-/x---x/----x/--xx-/----x/x---x/-xxx-",
  "4": "---x-/--xx-/-x-x-/x--x-/xxxxx/---x-/---x-",
  "5": "xxxxx/x----/xxxx-/----x/----x/x---x/-xxx-",
  "6": "--xx-/-x---/x----/xxxx-/x---x/x---x/-xxx-",
  "7": "xxxxx/----x/---x-/--x--/--x--/-x---/-x---",
  "8": "-xxx-/x---x/x---x/-xxx-/x---x/x---x/-xxx-",
  "9": "-xxx-/x---x/x---x/-xxxx/----x/---x-/-xx--",
  "₹": "xxxxx/---x-/xxxxx/---x-/xxx--/--x--/---x-",
  "%": "xx--x/xx--x/---x-/--x--/-x---/x--xx/x--xx",
  ".": "-/-/-/-/-/-/x",
  ",": "--/--/--/--/--/-x/x-",
  ":": "-/-/x/-/-/x/-",
  "-": "---/---/---/xxx/---/---/---",
  "–": "----/----/----/xxxx/----/----/----",
  L: "x---/x---/x---/x---/x---/x---/xxxx",
  C: "-xxx-/x---x/x----/x----/x----/x---x/-xxx-",
  r: "----/----/x-xx/xx--/x---/x---/x---",
  h: "x---/x---/x-x-/xx-x/x--x/x--x/x--x",
  m: "-----/-----/xx-x-/x-x-x/x-x-x/x-x-x/x-x-x",
  " ": "--/--/--/--/--/--/--",
};
const PITCH = 10;

/** `label` is what a screen reader says; `value` is what gets printed. */
export function DotText({ value, label = value, className }: { value: string; label?: string; className?: string }) {
  let col = 0;
  let d = "";
  for (const ch of value) {
    const rows = GLYPHS[ch]?.split("/");
    if (!rows) continue;
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === "x") d += `M${(col + x) * PITCH + 5} ${y * PITCH + 5}h0`;
    });
    col += rows[0].length + 1;
  }
  const width = Math.max(1, col - 1) * PITCH;
  return (
    <>
      <span className="sr-only">{label}</span>
      <svg
        aria-hidden
        viewBox={`0 0 ${width} 70`}
        preserveAspectRatio="xMinYMid meet"
        className={cn("print-in block h-9 w-auto max-w-full", className)}
      >
        <path d={d} fill="none" stroke="currentColor" strokeWidth="8.4" strokeLinecap="round" />
      </svg>
    </>
  );
}
