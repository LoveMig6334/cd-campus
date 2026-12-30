"use client";

import { memo, useEffect, useId, useState } from "react";
import type { House } from "@/lib/types";
import { HOUSE_ORDER, HOUSE_TH } from "@/lib/sport/backdrop";
import { HOUSE_HEX } from "@/lib/sport/colors";
import type { Standing } from "@/lib/sport/results";
import { cn } from "@/lib/cn";
import {
  dotTile,
  poly,
  rays,
  type Pt,
} from "@/components/scoreboard/backdrop/draw";
import {
  FrontKid,
  INK,
  PAPER,
  YELLOW,
  type Hair,
} from "@/components/scoreboard/backdrop/Kid";
import { toneOf } from "@/components/scoreboard/backdrop/BackdropArt";
import {
  burst,
  Ground,
  LAYER,
} from "@/components/scoreboard/backdrop/ClosingScreen";
import { Dots, Place } from "@/components/scoreboard/backdrop/scenes";
import { Word } from "@/components/scoreboard/backdrop/titles";

/* Final standings: a drum-roll title, then four columns with medals, each
   opened by the operator. Same comic world as the closing-day screen. */

type Metal = { face: string; edge: string; light: string };
const METALS: Record<number, Metal> = {
  1: { face: "#ffc91a", edge: "#e08e00", light: "#fff3a8" },
  2: { face: "#d3dae3", edge: "#8d99a8", light: "#ffffff" },
  3: { face: "#dd8f4f", edge: "#9c5220", light: "#ffd9b0" },
};
const FOURTH: Metal = { face: PAPER, edge: "#d9d9d9", light: PAPER };

const HAIR: Record<House, Hair> = {
  green: "pony",
  purple: "short",
  orange: "short",
  pink: "bun",
};

const CHEER = {
  left: [
    [-82, -132],
    [-94, -212],
  ],
  right: [
    [82, -132],
    [94, -212],
  ],
} as const;

/** Scalloped coin edge. */
const COIN = poly(
  Array.from({ length: 48 }, (_, i): Pt => {
    const t = (i / 48) * Math.PI * 2;
    const k = i % 2 ? 0.92 : 1;
    return [Math.cos(t) * k, Math.sin(t) * k];
  }),
);

/** Hangs from 0,0; the coin's centre is `drop` below. */
function Medal({
  rank,
  r,
  drop,
  ribbon,
  delay = 0,
}: {
  rank: number;
  r: number;
  drop: number;
  ribbon: [string, string];
  delay?: number;
}) {
  const id = useId();
  const metal = METALS[rank] ?? FOURTH;
  const w = r * 0.42;
  return (
    <g className="rs-swing" style={{ animationDelay: `${-rank * 0.6}s` }}>
      {rank <= 3 && (
        <g stroke={INK} strokeWidth={9} strokeLinejoin="round">
          <path
            d={`M${-w * 1.9} 0H${-w * 0.7}L${w * 0.75} ${drop - r * 0.7}H${-w * 0.55}Z`}
            fill={ribbon[0]}
          />
          <path
            d={`M${w * 1.9} 0H${w * 0.7}L${-w * 0.75} ${drop - r * 0.7}H${w * 0.55}Z`}
            fill={ribbon[1]}
          />
        </g>
      )}
      <g transform={`translate(0 ${drop})`}>
        <g
          className={rank <= 3 ? "rs-coin" : undefined}
          style={{ animationDelay: `${delay + 2 + rank * 0.5}s` }}
        >
          <path
            d={COIN}
            transform={`scale(${r})`}
            fill={metal.edge}
            stroke={INK}
            strokeWidth={11 / r}
            strokeLinejoin="round"
          />
          <circle r={r * 0.76} fill={metal.face} stroke={INK} strokeWidth={6} />
          <path
            d={`M${-r * 0.56} ${-r * 0.2}A${r * 0.6} ${r * 0.6} 0 0 1 ${-r * 0.1} ${-r * 0.59}`}
            fill="none"
            stroke={metal.light}
            strokeWidth={r * 0.1}
            strokeLinecap="round"
          />
          <text
            y={r * 0.37}
            textAnchor="middle"
            fontSize={r * 1.06}
            fontWeight={900}
            fill={INK}
          >
            {rank}
          </text>
          {rank <= 3 && (
            <>
              <clipPath id={id}>
                <circle r={r * 0.76} />
              </clipPath>
              <g clipPath={`url(#${id})`}>
                <g
                  className="rs-shine"
                  style={{ animationDelay: `${delay + rank * 0.35}s` }}
                >
                  <path
                    d={`M${-r * 0.34} ${-r}H${r * 0.1}L${-r * 0.1} ${r}H${-r * 0.54}Z`}
                    fill={PAPER}
                    opacity={0.75}
                    transform={`translate(${r * -1.8} 0)`}
                  />
                </g>
              </g>
            </>
          )}
        </g>
      </g>
    </g>
  );
}

function Trophy() {
  const gold = METALS[1];
  return (
    <g stroke={INK} strokeWidth={11} strokeLinejoin="round">
      {[1, -1].map((k) => (
        <g key={k} transform={`scale(${k} 1)`} fill="none">
          <path d="M96 -112C176 -124 176 -10 72 0" strokeWidth={42} />
          <path
            d="M96 -112C176 -124 176 -10 72 0"
            stroke={gold.edge}
            strokeWidth={20}
          />
        </g>
      ))}
      <path d="M-24 40H24L34 104H-34Z" fill={gold.edge} />
      <path
        d="M-108 -146H108C108 -20 62 50 0 54C-62 50 -108 -20 -108 -146Z"
        fill={gold.face}
      />
      <path d="M-120 -166H120V-134H-120Z" fill={gold.light} />
      <path
        d="M-74 -112C-72 -56 -58 -22 -36 0"
        fill="none"
        stroke={PAPER}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <path
        d="M0 -98L17 -62L56 -58L27 -31L35 8L0 -12L-35 8L-27 -31L-56 -58L-17 -62Z"
        fill={PAPER}
        strokeWidth={8}
      />
      <path d="M-78 100H78V142H-78Z" fill={INK} />
    </g>
  );
}

const TITLE_BURST = burst(700, 272, 24, 0.84);

/** The title: "ประกาศคะแนนรวม", every house waiting. */
export const ResultsIntro = memo(function ResultsIntro() {
  const corner = (house: House, x: number, y: number, delay: number) => (
    <Place x={x} y={y} s={0.98} className="rs-jump" delay={delay}>
      <FrontKid tone={toneOf(house)} hair={HAIR[house]} {...CHEER} />
    </Place>
  );
  return (
    <span className="relative block h-full w-full">
      <Ground />
      <svg
        viewBox="0 0 1920 1080"
        role="img"
        aria-label="ประกาศคะแนนรวม · Final standings"
        className={cn("font-poster", LAYER)}
      >
        {corner("green", 200, 300, 0)}
        {corner("purple", 1720, 300, -0.2)}
        {corner("orange", 200, 838, -0.35)}
        {corner("pink", 1720, 838, -0.5)}
        {(
          [
            [2, 660, 92],
            [1, 960, 106],
            [3, 1260, 92],
          ] as const
        ).map(([rank, x, r]) => (
          <g key={rank} transform={`translate(${x} 760)`}>
            <Medal rank={rank} r={r} drop={190} ribbon={[PAPER, YELLOW]} />
          </g>
        ))}
        <g transform="translate(960 552)">
          <g className="rs-slam">
            <g className="cl-pulse">
              <path d={TITLE_BURST} fill={INK} transform="translate(16 18)" />
              <path
                d={TITLE_BURST}
                fill={YELLOW}
                stroke={INK}
                strokeWidth={14}
                strokeLinejoin="round"
              />
            </g>
            <g className="rs-drum">
              <g transform="rotate(-4)">
                <Word text="ประกาศ" size={146} italic y={-54} />
                <Word text="คะแนนรวม" size={200} italic y={134} />
              </g>
            </g>
          </g>
        </g>
        <g transform="translate(960 196)">
          <g className="rs-trophy">
            <Trophy />
          </g>
        </g>
      </svg>
    </span>
  );
});

const COL_W = 400;
const COL_X = [250, 690, 1130, 1570];
/** Column top by rank: a staircase going down from first place. */
const COL_TOP = [450, 520, 585, 640];
const GHOST_TOP = 704;
const MEDAL = [
  { r: 108, drop: 158 },
  { r: 96, drop: 136 },
  { r: 80, drop: 108 },
  { r: 66, drop: 88 },
];

const COL_DOTS = dotTile(36, -200, 200, (x) => (x + 200) / 30);
const BACK_RAYS = rays([960, 760], 0, 4200, 0, 360, 40, 0.5);
const GLOW = rays([0, 0], 60, 260, 0, 360, 16, 0.5);
const CONFETTI = Array.from({ length: 44 }, (_, i) => ({
  x: (i * 379) % 1920,
  w: 16 + ((i * 7) % 14),
  h: 26 + ((i * 11) % 18),
  s: 3.4 + ((i * 13) % 22) / 10,
  color: [...HOUSE_ORDER.map((h) => HOUSE_HEX[h]), PAPER][i % 5],
}));

/**
 * The columns. A row that arrives while this is mounted has just been opened
 * by the operator and plays at once; rows already there when it mounts (a
 * reload, or the preview) wait for the transition and follow each other.
 */
export const ResultsPodium = memo(function ResultsPodium({
  rows,
  startMs,
}: {
  rows: Standing[];
  startMs: number;
}) {
  const start = startMs / 1000 + 0.2;
  const [initial] = useState(rows);
  const delayOf = (row: Standing) => {
    const i = initial.findIndex((r) => r.house === row.house);
    return i < 0 ? 0.05 : start + 0.4 + i * 0.25;
  };
  const winner = rows.find((r) => r.rank === 1);
  const label = [...rows]
    .sort((a, b) => a.slot - b.slot)
    .map((r) => `อันดับ ${r.rank} สี${HOUSE_TH[r.house]} ${r.score} คะแนน`)
    .join(", ");
  return (
    <svg
      viewBox="0 0 1920 1080"
      role="img"
      aria-label={`ผลคะแนนรวม ${label}`}
      className="font-poster block h-full w-full overflow-visible"
      style={{ background: YELLOW }}
    >
      <path d={BACK_RAYS} fill={PAPER} opacity={0.6} />
      {winner && <Confetti delay={delayOf(winner) + 1.2} />}

      <g transform="translate(960 176) rotate(-3)">
        <g className="rs-slam" style={{ animationDelay: `${start}s` }}>
          <Word text="ผลคะแนนรวม" size={168} italic />
        </g>
      </g>

      {COL_X.map((x, slot) => (
        <g key={slot} transform={`translate(${x} ${GHOST_TOP})`}>
          <g
            className="rs-rise"
            style={{ animationDelay: `${start + slot * 0.08}s` }}
          >
            <rect
              x={18 - COL_W / 2}
              y={18}
              width={COL_W}
              height={2400}
              fill={INK}
            />
            <rect
              x={-COL_W / 2}
              width={COL_W}
              height={2400}
              fill={PAPER}
              stroke={INK}
              strokeWidth={13}
            />
            <g transform="translate(0 276)">
              <g
                className="rs-ask"
                style={{ animationDelay: `${-slot * 0.35}s` }}
              >
                <Word text="?" size={260} fill={YELLOW} />
              </g>
            </g>
          </g>
        </g>
      ))}

      {rows.map((row) => (
        <Column key={row.house} row={row} delay={delayOf(row)} />
      ))}
    </svg>
  );
});

function Confetti({ delay }: { delay: number }) {
  // Kept from the first render: changing a delay would restart the fall.
  const [from] = useState(delay);
  return (
    <g className="rs-appear" style={{ animationDelay: `${from}s` }}>
      {CONFETTI.map((c, i) => (
        <g key={i} transform={`translate(${c.x} 0)`}>
          <rect
            className="rs-confetti"
            x={-c.w / 2}
            y={-c.h / 2}
            width={c.w}
            height={c.h}
            fill={c.color}
            stroke={INK}
            strokeWidth={4}
            style={{
              animationDuration: `${c.s}s`,
              animationDelay: `${from + (i % 9) * 0.3 - ((i * 0.61) % c.s) * 0.2}s`,
            }}
          />
        </g>
      ))}
    </g>
  );
}

function Column({
  row: { house, score, rank, slot },
  delay,
}: {
  row: Standing;
  delay: number;
}) {
  const [d] = useState(delay);
  const tone = toneOf(house);
  const top = COL_TOP[rank - 1];
  const medal = MEDAL[rank - 1];
  return (
    <g transform={`translate(${COL_X[slot]} ${top})`}>
      <g className="rs-popup" style={{ animationDelay: `${d + 0.65}s` }}>
        <Place x={0} y={-90} s={0.55} className="rs-jump" delay={-slot * 0.17}>
          <FrontKid tone={tone} hair={HAIR[house]} {...CHEER} />
        </Place>
      </g>
      <g className="rs-rise" style={{ animationDelay: `${d}s` }}>
        <rect
          x={18 - COL_W / 2}
          y={18}
          width={COL_W}
          height={2400}
          fill={INK}
        />
        <rect x={-COL_W / 2} width={COL_W} height={2400} fill={tone.base} />
        <svg
          x={-COL_W / 2}
          y={0}
          width={COL_W}
          height={2400}
          viewBox={`${-COL_W / 2} 0 ${COL_W} 2400`}
        >
          <Dots tile={COL_DOTS} color={tone.deep} opacity={0.5} />
        </svg>
        <rect
          x={-COL_W / 2}
          width={COL_W}
          height={2400}
          fill="none"
          stroke={INK}
          strokeWidth={13}
        />
        <Word
          text={`สี${HOUSE_TH[house]}`}
          size={82}
          y={868 - top}
          shadow={8}
        />
        <g transform={`translate(0 ${1002 - top})`}>
          <CountUp to={score} delay={d + 0.4} />
        </g>
        <text
          y={1056 - top}
          textAnchor="middle"
          fontSize={42}
          fontWeight={900}
          fill={INK}
        >
          คะแนน
        </text>
      </g>
      {rank === 1 && (
        <g className="rs-appear" style={{ animationDelay: `${d + 1.25}s` }}>
          {/* Nested svg clips the glow to the column, above the name. */}
          <svg
            x={6 - COL_W / 2}
            y={6}
            width={COL_W - 12}
            height={774 - top}
            viewBox={`${6 - COL_W / 2} ${6 - medal.drop} ${COL_W - 12} ${774 - top}`}
          >
            <path d={GLOW} fill={YELLOW} className="rs-glow" />
          </svg>
        </g>
      )}
      <g className="rs-drop" style={{ animationDelay: `${d + 0.85}s` }}>
        <Medal
          rank={rank}
          {...medal}
          ribbon={[PAPER, tone.light]}
          delay={d + 1.6}
        />
      </g>
    </g>
  );
}

const COUNT_MS = 900;

function CountUp({ to, delay }: { to: number; delay: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let frame = 0;
    const begin = performance.now() + delay * 1000;
    const tick = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - begin) / COUNT_MS));
      setShown(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, delay]);
  // Sized for the final number, so it doesn't jump while counting.
  const digits = String(to).length;
  const size = digits > 4 ? 106 : digits > 3 ? 128 : 148;
  return <Word text={shown.toLocaleString("en-US")} size={size} shadow={10} />;
}
