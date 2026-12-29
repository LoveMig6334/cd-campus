import {
  HOUSE_ORDER,
  HOUSE_TH,
  type HousePair,
  type Side,
} from "@/lib/sport/backdrop";
import { HOUSE_HEX } from "@/lib/sport/colors";
import { cn } from "@/lib/cn";

const SIDE_TH: Record<Side, string> = { a: "ฝั่งซ้าย", b: "ฝั่งขวา" };

/** Sized in em: the parent's font-size scales the whole bar. */
export function HousePicker({
  pair,
  onPick,
  onSwap,
}: {
  pair: HousePair;
  onPick: (side: Side, house: (typeof HOUSE_ORDER)[number]) => void;
  onSwap: () => void;
}) {
  const column = (side: Side) => (
    <div
      role="group"
      aria-label={`เลือกสี${SIDE_TH[side]}`}
      className="flex flex-col items-center gap-[0.45em] px-[0.9em] pt-[0.35em] pb-[0.7em]"
    >
      <span
        aria-live="polite"
        className="font-poster text-[2.1em] leading-[1.25] font-black whitespace-nowrap"
        style={{ color: HOUSE_HEX[pair[side]] }}
      >
        สี{HOUSE_TH[pair[side]]}
      </span>
      <div className="flex gap-[0.5em]">
        {HOUSE_ORDER.map((h) => {
          const on = pair[side] === h;
          const taken = !on && (pair.a === h || pair.b === h);
          return (
            <button
              key={h}
              type="button"
              aria-pressed={on}
              aria-label={`สี${HOUSE_TH[h]}`}
              title={taken ? `สลับฝั่งกับสี${HOUSE_TH[h]}` : `สี${HOUSE_TH[h]}`}
              onClick={() => onPick(side, h)}
              className={cn(
                "size-[2.5em] cursor-pointer rounded-full border-[0.2em] transition-transform duration-150 focus-visible:outline-[0.18em] focus-visible:outline-offset-[0.14em] focus-visible:outline-white",
                on ? "scale-110 border-white" : "border-ink hover:scale-105",
                taken && "border-current bg-transparent!",
              )}
              style={{ background: HOUSE_HEX[h], color: HOUSE_HEX[h] }}
            />
          );
        })}
      </div>
    </div>
  );
  return (
    <div className="border-ink bg-paper flex items-stretch rounded-[1.1em] border-[0.22em] p-[0.3em] shadow-[0.4em_0.4em_0_var(--color-ink)]">
      <div className="bg-ink rounded-l-[0.7em]">{column("a")}</div>
      <button
        type="button"
        onClick={onSwap}
        aria-label="สลับฝั่ง"
        title="สลับฝั่ง"
        className="bg-yellow text-ink hover:bg-paper focus-visible:outline-ink font-poster cursor-pointer px-[0.35em] text-[2.6em] leading-none font-black italic transition-colors focus-visible:outline-[0.1em] focus-visible:outline-offset-[-0.2em]"
      >
        VS
      </button>
      <div className="bg-ink rounded-r-[0.7em]">{column("b")}</div>
    </div>
  );
}
