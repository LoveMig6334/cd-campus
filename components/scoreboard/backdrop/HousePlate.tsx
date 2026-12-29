import { HOUSE_TH, type HousePair, type Side } from "@/lib/sport/backdrop";
import { contrastText, HOUSE_HEX } from "@/lib/sport/colors";
import { cn } from "@/lib/cn";

/** On-air version of HousePicker: only the two houses that play, big. */
export function HousePlate({ pair }: { pair: HousePair }) {
  const half = (side: Side) => {
    const bg = HOUSE_HEX[pair[side]];
    return (
      <span
        className={cn(
          "font-poster grid w-[4.6em] place-items-center py-[0.14em] text-[3.5em] leading-[1.35] font-black whitespace-nowrap",
          side === "a" ? "rounded-l-[0.2em]" : "rounded-r-[0.2em]",
        )}
        style={{ background: bg, color: contrastText(bg) }}
      >
        สี{HOUSE_TH[pair[side]]}
      </span>
    );
  };
  return (
    <div className="border-ink bg-paper flex items-stretch rounded-[1.1em] border-[0.22em] p-[0.3em] shadow-[0.4em_0.4em_0_var(--color-ink)]">
      {half("a")}
      <span className="bg-ink text-yellow font-poster grid place-items-center px-[0.4em] text-[2.8em] leading-none font-black italic">
        VS
      </span>
      {half("b")}
    </div>
  );
}
