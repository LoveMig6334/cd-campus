import { memo } from "react";
import type { House } from "@/lib/types";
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
  Kid,
  PAPER,
  YELLOW,
  type Hair,
  type Pose,
  type Tone,
} from "@/components/scoreboard/backdrop/Kid";
import {
  BACKPEDAL,
  Ball,
  BOTTOM,
  Dots,
  FAR,
  Hoop,
  Mirror,
  Place,
  PULL,
  PUSH,
  Rope,
  SPRINT,
  TOP,
} from "@/components/scoreboard/backdrop/scenes";
import { toneOf } from "@/components/scoreboard/backdrop/BackdropArt";
import { Word } from "@/components/scoreboard/backdrop/titles";

/* Closing-day holding screen: each house owns a corner, the four collide
   behind the title, and every corner keeps competing. */

const GREEN = toneOf("green");
const PURPLE = toneOf("purple");
const ORANGE = toneOf("orange");
const PINK = toneOf("pink");

const C: Pt = [960, 470];
const TRACK_Y = 916;

/* Jagged seams that cross at the centre. */
const SEAM_V: Pt[] = [
  [1520, TOP],
  [1040, 90],
  [1108, 128],
  C,
  [812, 800],
  [884, 840],
  [420, BOTTOM],
];
const SEAM_H: Pt[] = [
  [-FAR, 760],
  [300, 520],
  [352, 582],
  C,
  [1568, 372],
  [1620, 436],
  [FAR * 2, 200],
];
const UP = SEAM_V.slice(0, 4);
const DOWN = SEAM_V.slice(3);
const LEFT = SEAM_H.slice(0, 4);
const RIGHT = SEAM_H.slice(3);
const line = (pts: Pt[]) => `M${pts.map((p) => p.join(" ")).join("L")}`;

const CORNER = {
  green: poly([[-FAR, TOP], ...UP, ...[...LEFT].reverse()]),
  purple: poly([[FAR * 2, TOP], ...UP, ...RIGHT]),
  orange: poly([[-FAR, BOTTOM], ...LEFT, ...DOWN.slice(1)]),
  pink: poly([[FAR * 2, BOTTOM], ...[...RIGHT].reverse(), ...DOWN.slice(1)]),
};

const GREEN_DOTS = dotTile(44, -1200, 1200, (x) =>
  Math.min(17, (900 - x) / 58),
);
const PINK_DOTS = dotTile(44, 800, 3120, (x) => Math.min(17, (x - 900) / 58));
const SUN = rays(C, 0, 4200, 0, 360, 36, 0.5);

/** Comic burst; alternating long and short spikes. */
export function burst(
  rx: number,
  ry: number,
  spikes: number,
  dip: number,
): string {
  return poly(
    Array.from({ length: spikes * 2 }, (_, i): Pt => {
      const t = (i / (spikes * 2)) * Math.PI * 2;
      const k = i % 2 ? dip : i % 4 ? 0.9 : 1;
      return [Math.cos(t) * rx * k, Math.sin(t) * ry * k];
    }),
  );
}
const BURST = burst(596, 322, 22, 0.82);

/* Run cycle: contact, passing, then the same with the legs swapped. */
const RUN: Pose[] = (() => {
  const passing: Pose = {
    ...SPRINT,
    chest: [40, -106],
    head: [74, -184],
    nearArm: [
      [44, -52],
      [92, -72],
    ],
    farArm: [
      [8, -60],
      [34, -30],
    ],
    nearLeg: [
      [70, 48],
      [-6, 92],
      [4, 126],
    ],
    farLeg: [
      [20, 82],
      [-2, 160],
      [34, 166],
    ],
  };
  const swap = (p: Pose): Pose => ({
    ...p,
    nearArm: p.farArm,
    farArm: p.nearArm,
    nearLeg: p.farLeg,
    farLeg: p.nearLeg,
  });
  return [SPRINT, passing, swap(SPRINT), swap(passing)];
})();
const FRAME_S = 0.11;

/** On the yellow track a runner needs the house colour itself, not its shade. */
const bright = (t: Tone): Tone => ({ ...t, deep: t.base });

const RUNNERS: {
  house: House;
  hair: Hair;
  x: number;
  y: number;
  period: number;
  delay: number;
}[] = [
  { house: "purple", hair: "pony", x: 1290, y: 946, period: 5.4, delay: -1.2 },
  { house: "green", hair: "short", x: 560, y: 946, period: 4.3, delay: -3 },
  { house: "pink", hair: "bun", x: 930, y: 986, period: 6.1, delay: -4.4 },
  { house: "orange", hair: "short", x: 240, y: 986, period: 4.9, delay: -0.4 },
];

function Runner({ house, hair, x, y, period, delay }: (typeof RUNNERS)[0]) {
  const tone = bright(toneOf(house));
  return (
    <g transform={`translate(${x} ${y}) scale(0.5)`}>
      <g
        className="cl-surge"
        style={{ animationDuration: `${period}s`, animationDelay: `${delay}s` }}
      >
        {RUN.map((pose, i) => (
          <g
            key={i}
            className="cl-frame"
            opacity={i === 0 ? 1 : 0}
            style={{
              animationDuration: `${FRAME_S * RUN.length}s`,
              animationDelay: `${(i - RUN.length) * FRAME_S + delay}s`,
            }}
          >
            <Kid pose={pose} tone={tone} hair={hair} mood="grit" />
          </g>
        ))}
      </g>
    </g>
  );
}

function Puller({ i, tone, hair }: { i: number; tone: Tone; hair: Hair }) {
  return (
    <Place x={144 + i * 240} y={738} s={0.98} className="bd-heave" delay={-i}>
      <Kid pose={PULL} tone={tone} hair={hair} mood="grit" layer="body" />
    </Place>
  );
}
function PullerArm({ i, tone }: { i: number; tone: Tone }) {
  return (
    <Place x={144 + i * 240} y={738} s={0.98} className="bd-heave" delay={-i}>
      <Kid pose={PULL} tone={tone} layer="arm" />
    </Place>
  );
}

export const LAYER = "absolute inset-0 h-full w-full overflow-visible";

/** Two stacked layers, so the busy ground is painted once, not every frame. */
export function ClosingArt() {
  return (
    <span
      role="img"
      aria-label="การแข่งขันปิดกีฬาสี · Sports Day finals"
      className="relative block h-full w-full"
    >
      <Ground />
      <Action />
    </span>
  );
}

export function Ground() {
  return (
    <svg
      viewBox="0 0 1920 1080"
      aria-hidden
      className={cn(LAYER, "will-change-transform")}
    >
      <defs>
        {(["green", "purple", "orange", "pink"] as const).map((h) => (
          <clipPath key={h} id={`cl-${h}`}>
            <path d={CORNER[h]} />
          </clipPath>
        ))}
      </defs>

      {/* Four corners, four patterns */}
      <g clipPath="url(#cl-green)">
        <path d={CORNER.green} fill={GREEN.base} />
        <Dots tile={GREEN_DOTS} color={GREEN.deep} opacity={0.6} />
      </g>
      <g clipPath="url(#cl-purple)">
        <path d={CORNER.purple} fill={PURPLE.base} />
        <path d={SUN} fill={PURPLE.deep} opacity={0.65} />
      </g>
      <g clipPath="url(#cl-orange)">
        <path d={CORNER.orange} fill={ORANGE.base} />
        <path d={SUN} fill={ORANGE.deep} opacity={0.6} />
      </g>
      <g clipPath="url(#cl-pink)">
        <path d={CORNER.pink} fill={PINK.base} />
        <Dots tile={PINK_DOTS} color={PINK.deep} opacity={0.6} />
      </g>
      {[SEAM_H, SEAM_V].map((s, i) => (
        <g key={i} fill="none" strokeLinejoin="miter" strokeMiterlimit={6}>
          <path d={line(s)} stroke={INK} strokeWidth={62} />
          <path d={line(s)} stroke={PAPER} strokeWidth={38} />
        </g>
      ))}
    </svg>
  );
}

function Action() {
  return (
    <svg
      viewBox="0 0 1920 1080"
      aria-hidden
      className={cn("font-poster", LAYER)}
    >
      {/* Green corner: hoop */}
      <Place x={206} y={262} s={0.98} className="cl-wander">
        <g className="bd-hop">
          <FrontKid
            tone={GREEN}
            hair="pony"
            tilt={-6}
            left={[
              [-88, -128],
              [-104, -206],
            ]}
            right={[
              [88, -128],
              [104, -206],
            ]}
            behind={
              <g className="cl-hula">
                <Hoop rx={142} ry={44} color={YELLOW} half="back" />
              </g>
            }
            front={
              <g className="cl-hula">
                <Hoop rx={142} ry={44} color={YELLOW} half="front" />
              </g>
            }
          />
        </g>
      </Place>

      {/* Purple corner: carrying the ball */}
      <Mirror>
        <Place x={128} y={236} s={0.92} className="cl-wander" delay={-2.2}>
          <g className="bd-hop">
            <Kid pose={PUSH} tone={PURPLE} hair="short" />
            <g transform="translate(212 0) scale(-1 1)">
              <Kid
                pose={BACKPEDAL}
                tone={PURPLE}
                hair="pony"
                held={
                  <g transform="translate(106 -48)">
                    <Ball r={64} p={YELLOW} q={PURPLE.light} />
                  </g>
                }
              />
            </g>
          </g>
        </Place>
      </Mirror>

      {/* Orange against pink: tug of war along the bottom */}
      <g className="cl-tug">
        <Puller i={0} tone={ORANGE} hair="pony" />
        <Puller i={1} tone={ORANGE} hair="short" />
        <Mirror>
          <Puller i={0} tone={PINK} hair="short" />
          <Puller i={1} tone={PINK} hair="bun" />
        </Mirror>
        <g transform="translate(0 682)">
          <Rope />
          <g stroke={INK} strokeWidth={10} strokeLinejoin="round">
            <path d="M940 14L898 132L936 116L956 150L968 20Z" fill={YELLOW} />
            <path d="M956 20L974 152L996 118L1032 130L982 12Z" fill={YELLOW} />
            <rect
              x={926}
              y={-36}
              width={68}
              height={72}
              rx={16}
              fill={YELLOW}
            />
          </g>
        </g>
        <PullerArm i={0} tone={ORANGE} />
        <PullerArm i={1} tone={ORANGE} />
        <Mirror>
          <PullerArm i={0} tone={PINK} />
          <PullerArm i={1} tone={PINK} />
        </Mirror>
      </g>

      {/* The race: runners trade places while the track rushes past */}
      <path
        d={`M${-FAR} ${TRACK_Y}H${FAR * 2}V${BOTTOM}H${-FAR}Z`}
        fill={PAPER}
        stroke={INK}
        strokeWidth={12}
      />
      <path
        d={`M${-FAR} ${TRACK_Y + 66}H${FAR * 2}M${-FAR} ${TRACK_Y + 132}H${FAR * 2}`}
        stroke={INK}
        strokeWidth={9}
        strokeDasharray="120 80"
        className="cl-track"
      />
      {RUNNERS.map((r) => (
        <Runner key={r.house} {...r} />
      ))}

      {/* Title */}
      <g transform={`translate(${C[0]} 330)`}>
        <g className="cl-pulse">
          <path d={BURST} fill={INK} transform="translate(16 18)" />
          <path
            d={BURST}
            fill={YELLOW}
            stroke={INK}
            strokeWidth={14}
            strokeLinejoin="round"
          />
        </g>
        <g transform="rotate(-4)">
          <Word text="การแข่งขัน" size={132} italic y={-74} />
          <Word text="ปิดกีฬาสี" size={226} italic y={132} />
        </g>
      </g>
    </svg>
  );
}

const Art = memo(ClosingArt);

export function ClosingScreen({ now }: { now: number }) {
  const time = new Date(now).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  return (
    <div className="relative h-full">
      <Art />
      <svg
        viewBox="0 0 1920 1080"
        className="font-poster absolute inset-0 h-full w-full overflow-visible"
      >
        <rect x={840} y={544} width={240} height={76} rx={20} fill={INK} />
        <text
          x={960}
          y={600}
          textAnchor="middle"
          fontSize={50}
          fontWeight={900}
          fill={PAPER}
        >
          {time}
        </text>
      </svg>
    </div>
  );
}
