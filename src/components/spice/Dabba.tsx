import { SPICE, type Spice } from "./SpiceTile";
import { cn } from "@/lib/utils";

/** Clockwise from the top, then the one in the middle. Same order as the logo. */
export const DABBA: Spice[] = ["mirchi", "haldi", "patta", "dalchini", "kokum", "masoor", "kaala"];

const spot = (i: number) => {
  const angle = (i * 60 - 90) * (Math.PI / 180);
  return i === 6 ? { left: "50%", top: "50%" } : { left: `${50 + Math.cos(angle) * 29.6}%`, top: `${50 + Math.sin(angle) * 29.6}%` };
};

/** The steel spice box from an Indian kitchen, seen from above: seven bowls in a round tray. Decoration. */
export function Dabba({ icons = [], lit = null, className }: { icons?: React.ReactNode[]; lit?: number | null; className?: string }) {
  return (
    <div aria-hidden className={cn("relative aspect-square w-full select-none", className)}>
      <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_210deg,#fffefb,#cfc7b9_18%,#f8f5ee_34%,#bdb4a4_52%,#fbf9f4_70%,#c9c0b1_86%,#fffefb)] shadow-[0_44px_60px_-34px_rgb(20_23_43/0.7)]" />
      <div className="absolute inset-[3.2%] rounded-full bg-[radial-gradient(circle_at_34%_24%,#fbf8f2,#e4dccf_62%,#d3cabb)] shadow-[inset_0_10px_22px_rgb(20_23_43/0.26),inset_0_-3px_6px_rgb(255_255_255/0.9)]" />
      {DABBA.map((spice, i) => (
        <span
          key={spice}
          style={spot(i)}
          className={cn(
            "absolute size-[27.4%] -translate-1/2 rounded-full bg-[linear-gradient(150deg,#fffefb,#c3baab)] p-[1.1%] shadow-[0_8px_12px_-5px_rgb(20_23_43/0.45)] transition-transform duration-500 ease-out",
            lit === i && "scale-[1.09]"
          )}
        >
          <span className={cn("spice flex size-full items-center justify-center rounded-full shadow-[inset_0_7px_14px_rgb(0_0_0/0.38),inset_0_-2px_4px_rgb(255_255_255/0.18)]", SPICE[spice])}>
            {/* The heap in the middle of the bowl catches the light */}
            <span className="absolute inset-0 -z-10 rounded-full bg-[radial-gradient(circle_at_42%_36%,rgb(255_255_255/0.24),transparent_52%)]" />
            {icons[i]}
          </span>
        </span>
      ))}
    </div>
  );
}
