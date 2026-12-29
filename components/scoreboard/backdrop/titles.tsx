import type { BackdropEvent, BackdropId } from "@/lib/sport/backdrop";
import { INK, PAPER, YELLOW } from "@/components/scoreboard/backdrop/Kid";

/* Lettering is part of each sport's artwork: it charges, chases, strains,
   curves or bounces the way the game does. */

export function Word({
  text,
  size,
  x = 0,
  y = 0,
  fill = PAPER,
  italic = false,
  shadow = 14,
}: {
  text: string;
  size: number;
  x?: number;
  y?: number;
  fill?: string;
  italic?: boolean;
  shadow?: number;
}) {
  const common = {
    textAnchor: "middle" as const,
    fontSize: size,
    fontStyle: italic ? "italic" : "normal",
    strokeLinejoin: "round" as const,
  };
  return (
    <g transform={`translate(${x} ${y})`}>
      <text
        {...common}
        x={shadow}
        y={shadow}
        fill={INK}
        stroke={INK}
        strokeWidth={size * 0.15}
        aria-hidden
      >
        {text}
      </text>
      <text
        {...common}
        fill={INK}
        stroke={INK}
        strokeWidth={size * 0.15}
        aria-hidden
      >
        {text}
      </text>
      <text {...common} fill={fill}>
        {text}
      </text>
    </g>
  );
}

const TITLES: Record<BackdropId, (e: BackdropEvent) => React.JSX.Element> = {
  "relay-boys": (e) => (
    <g transform="translate(960 262) rotate(-4)">
      <Word text={e.th} size={200} italic x={-206} />
      <Word text={e.division!} size={200} italic x={360} fill={YELLOW} />
    </g>
  ),
  "relay-girls": (e) => (
    <g transform="translate(960 262) rotate(-4)">
      <Word text={e.th} size={200} italic x={-241} />
      <Word text={e.division!} size={200} italic x={360} fill={YELLOW} />
    </g>
  ),
  "tug-of-war": () => (
    <g transform="translate(960 262) scale(1.42 1)">
      <Word text="ชัก" size={236} x={-236} />
      <Word text="เย่อ" size={236} x={222} />
    </g>
  ),
  "hoop-chain": () => (
    <g transform="translate(960 1384)">
      {[
        ["ลอด", -21.8],
        ["ห่วง", -5],
        ["ควง", 11.6],
        ["รู", 23.4],
      ].map(([t, deg]) => (
        <g key={t} transform={`rotate(${deg}) translate(0 -1176)`}>
          <Word text={t as string} size={186} fill={YELLOW} />
        </g>
      ))}
    </g>
  ),
  "ball-carry": () => (
    <g transform="translate(960 0)">
      {(
        [
          ["พา", -556, 268, -7],
          ["บอล", -196, 232, 4],
          ["ข้าม", 212, 274, -4],
          ["ฝั่ง", 566, 262, 6],
        ] as const
      ).map(([t, x, y, r]) => (
        <g key={t} transform={`translate(${x} ${y}) rotate(${r})`}>
          <Word text={t} size={208} />
        </g>
      ))}
    </g>
  ),
};

export function BackdropTitle({ event }: { event: BackdropEvent }) {
  return (
    <g className="bd-title" style={{ fontWeight: 900 }}>
      {TITLES[event.id](event)}
    </g>
  );
}
