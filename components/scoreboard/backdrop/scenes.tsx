import { useId, type ReactNode } from "react";
import type { BackdropId } from "@/lib/sport/backdrop";
import {
  dotTile,
  poly,
  rays,
  type DotTile,
  type Pt,
} from "@/components/scoreboard/backdrop/draw";
import {
  FrontKid,
  INK,
  Kid,
  PAPER,
  YELLOW,
  type Pose,
  type Tone,
} from "@/components/scoreboard/backdrop/Kid";

/* Every scene is drawn on a 1920×1080 stage. Colour fields run far past the
   stage so any screen shape is filled edge to edge without cropping the art. */

type SceneProps = { a: Tone; b: Tone; uid: string };

const FAR = 3000;
const TOP = -2600;
const BOTTOM = 3700;

/** Halftone field: one row pair, repeated down the screen as an SVG pattern. */
function Dots({
  tile,
  color,
  opacity,
  x1 = tile.x + Math.max(tile.width, FAR * 2),
}: {
  tile: DotTile;
  color: string;
  opacity: number;
  x1?: number;
}) {
  const id = useId();
  const x0 = tile.repeatX ? -FAR : tile.x;
  const right = tile.repeatX ? x1 : tile.x + tile.width;
  return (
    <>
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        x={tile.x}
        width={tile.width}
        height={tile.height}
      >
        <path d={tile.d} fill={color} />
      </pattern>
      <rect
        x={x0}
        y={TOP}
        width={right - x0}
        height={BOTTOM - TOP}
        fill={`url(#${id})`}
        opacity={opacity}
      />
    </>
  );
}

function Mirror({ children }: { children: ReactNode }) {
  return <g transform="translate(1920 0) scale(-1 1)">{children}</g>;
}

function Place({
  x,
  y,
  s,
  className,
  delay,
  children,
}: {
  x: number;
  y: number;
  s: number;
  className?: string;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g
        className={className}
        style={delay ? { animationDelay: `${delay}s` } : undefined}
      >
        {children}
      </g>
    </g>
  );
}

function Slam({ side, children }: { side: "a" | "b"; children: ReactNode }) {
  return (
    <g className={side === "a" ? "bd-in-left" : "bd-in-right"}>{children}</g>
  );
}

/* ------------------------------------------------------------------ */
/* วิ่งเปรี้ยว ชาย — head-on charge, split by a lightning bolt            */
/* ------------------------------------------------------------------ */

const BOLT: Pt[] = [
  [2320, TOP],
  [1010, 330],
  [1110, 372],
  [905, 640],
  [1000, 676],
  [780, 1080],
  [-554, BOTTOM],
];
const boltEdge = (dx: number) => BOLT.map(([x, y]) => [x + dx, y] as Pt);

const CHARGE_DOTS = dotTile(34, -1484, 1100, (x) =>
  Math.min(16, 15 - (x + 200) / 62),
);

const SPEED = [
  [-700, 452, 330, 16],
  [-700, 520, 190, 9],
  [-700, 610, 250, 20],
  [-700, 716, 140, 10],
  [-700, 790, 300, 14],
]
  .map(([x, y, tip, h]) =>
    poly([
      [x, y - h],
      [tip, y],
      [x, y + h],
    ]),
  )
  .join("");

const SPRINT: Pose = {
  chest: [46, -96],
  head: [84, -172],
  tilt: 8,
  nearArm: [
    [118, -84],
    [178, -130],
  ],
  farArm: [
    [-22, -66],
    [-66, -108],
  ],
  farLeg: [
    [92, 22],
    [66, 106],
    [100, 116],
  ],
  nearLeg: [
    [-34, 90],
    [-128, 104],
    [-150, 138],
  ],
};

function Cloth() {
  return (
    <path
      d="M176 -134C150 -190 108 -214 60 -236C36 -248 10 -236 -28 -262C-22 -290 -30 -308 -46 -330C0 -318 26 -330 66 -316C130 -294 172 -226 190 -142Z"
      fill={PAPER}
      stroke={INK}
      strokeWidth={9}
      strokeLinejoin="round"
      className="bd-flap"
      style={{ transformOrigin: "180px -134px" }}
    />
  );
}

function RelayPost({ x, y, tone }: { x: number; y: number; tone: Tone }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy={6} rx={74} ry={20} fill={INK} />
      <path
        d="M-17 0V-470H17V0Z"
        fill={PAPER}
        stroke={INK}
        strokeWidth={9}
        strokeLinejoin="round"
      />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M-17 ${-30 - i * 118}L17 ${-64 - i * 118}V${-118 - i * 118}L-17 ${-84 - i * 118}Z`}
          fill={tone.deep}
        />
      ))}
      <path
        d="M17 -462C70 -486 104 -434 168 -458L150 -404L172 -352C112 -330 72 -382 17 -356Z"
        fill={YELLOW}
        stroke={INK}
        strokeWidth={9}
        strokeLinejoin="round"
      />
    </g>
  );
}

function RelayBoys({ a, b, uid }: SceneProps) {
  const half = (tone: Tone) => (
    <>
      <Dots tile={CHARGE_DOTS} color={tone.deep} opacity={0.55} />
      <path d={SPEED} fill={PAPER} />
      <path d={`M${-FAR} 905H2600V${BOTTOM}H${-FAR}Z`} fill={tone.deep} />
      <path
        d={`M${-FAR} 962H2600M${-FAR} 1034H2600`}
        stroke={PAPER}
        strokeWidth={7}
      />
      <path d={`M${-FAR} 905H2600`} stroke={INK} strokeWidth={9} />
    </>
  );
  return (
    <>
      <rect x={-FAR} y={-FAR} width={FAR * 3} height={FAR * 3} fill={a.base} />
      <Slam side="a">
        {half(a)}
        <RelayPost x={92} y={924} tone={a} />
      </Slam>
      <defs>
        <clipPath id={`${uid}-bolt`}>
          <path d={poly([...boltEdge(0), [FAR * 2, BOTTOM], [FAR * 2, TOP]])} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}-bolt)`}>
        <rect x={0} y={-FAR} width={FAR * 2} height={FAR * 3} fill={b.base} />
        <Mirror>
          {half(b)}
          <RelayPost x={92} y={924} tone={b} />
        </Mirror>
      </g>
      <path
        d={poly([...boltEdge(-34), ...boltEdge(34).reverse()])}
        fill={YELLOW}
        stroke={INK}
        strokeWidth={12}
        strokeLinejoin="miter"
      />
      <Slam side="a">
        <Place x={436} y={714} s={1.48} className="bd-run">
          <Cloth />
          <Kid pose={SPRINT} tone={a} mood="grit" />
        </Place>
      </Slam>
      <Slam side="b">
        <Mirror>
          <Place x={436} y={714} s={1.48} className="bd-run" delay={-0.25}>
            <Cloth />
            <Kid pose={SPRINT} tone={b} mood="grit" />
          </Place>
        </Mirror>
      </Slam>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* วิ่งเปรี้ยว หญิง — the track from above, two teams chasing in a swirl   */
/* ------------------------------------------------------------------ */

const EYE: Pt = [960, 584];
const RING = 212;

const SWIRL_DOTS = dotTile(40, -1200, 3120, (x) =>
  Math.min(15, (Math.abs(x - EYE[0]) - 250) / 42),
);

const LEAP: Pose = {
  chest: [26, -100],
  head: [48, -180],
  tilt: 4,
  nearArm: [
    [-34, -78],
    [-92, -118],
  ],
  farArm: [
    [84, -150],
    [122, -214],
  ],
  nearLeg: [
    [94, 6],
    [178, 40],
    [214, 30],
  ],
  farLeg: [
    [-78, 50],
    [-168, 30],
    [-200, 54],
  ],
};

function Ribbon() {
  return (
    <path
      d="M124 -214C60 -330 -70 -334 -138 -262C-196 -200 -262 -214 -300 -262C-292 -190 -214 -138 -130 -208C-60 -266 34 -262 108 -196Z"
      fill={PAPER}
      stroke={INK}
      strokeWidth={9}
      strokeLinejoin="round"
      className="bd-flap"
      style={{ transformOrigin: "120px -208px" }}
    />
  );
}

/** Top view of a relay post: base plate, pole and pennant. */
function PostFromAbove({ x, y, tone }: { x: number; y: number; tone: Tone }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth={8}>
      <circle r={42} fill={tone.base} />
      <path
        d="M0 -10L78 -34L62 0L78 32L0 12Z"
        fill={YELLOW}
        strokeLinejoin="round"
      />
      <circle r={16} fill={PAPER} />
    </g>
  );
}

function RelayGirls({ a, b, uid }: SceneProps) {
  const [cx, cy] = EYE;
  const h = RING / 2;
  // Vertical seam that winds through the ring as an S.
  const seam = `V${cy - RING}A${h} ${h} 0 0 1 ${cx} ${cy}A${h} ${h} 0 0 0 ${cx} ${cy + RING}`;
  const sweep = (rot: number, tone: Tone) => (
    <g transform={`rotate(${rot} ${cx} ${cy})`}>
      <path
        d={`M${cx - 256} ${cy + 34}A258 258 0 0 1 ${cx - 34} ${cy - 256}`}
        fill="none"
        stroke={INK}
        strokeWidth={44}
      />
      <path
        d={`M${cx - 257} ${cy + 26}A258 258 0 0 1 ${cx - 40} ${cy - 255}`}
        fill="none"
        stroke={tone.light}
        strokeWidth={26}
      />
      <path
        d={`M${cx - 48} ${cy - 304}L${cx + 42} ${cy - 256}L${cx - 40} ${cy - 200}Z`}
        fill={tone.light}
        stroke={INK}
        strokeWidth={9}
        strokeLinejoin="round"
      />
    </g>
  );
  return (
    <>
      <rect x={-FAR} y={-FAR} width={FAR * 3} height={FAR * 3} fill={a.base} />
      <path
        d={`M${cx} ${-FAR}${seam}V${FAR}H${FAR * 2}V${-FAR}Z`}
        fill={b.base}
      />
      <defs>
        <clipPath id={`${uid}-swirl`}>
          <path d={`M${cx} ${-FAR}${seam}V${FAR}H${FAR * 2}V${-FAR}Z`} />
        </clipPath>
      </defs>
      <Dots tile={SWIRL_DOTS} color={a.deep} opacity={0.5} />
      <g clipPath={`url(#${uid}-swirl)`}>
        <rect x={0} y={-FAR} width={FAR * 2} height={FAR * 3} fill={b.base} />
        <Dots tile={SWIRL_DOTS} color={b.deep} opacity={0.5} />
      </g>
      <path
        d={`M${cx} ${-FAR}${seam}V${FAR}`}
        fill="none"
        stroke={INK}
        strokeWidth={34}
      />
      <path
        d={`M${cx} ${-FAR}${seam}V${FAR}`}
        fill="none"
        stroke={PAPER}
        strokeWidth={16}
      />
      <g className="bd-orbit" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {sweep(0, a)}
        {sweep(180, b)}
      </g>
      <PostFromAbove x={cx} y={cy - h} tone={a} />
      <g transform={`rotate(180 ${cx} ${cy + h})`}>
        <PostFromAbove x={cx} y={cy + h} tone={b} />
      </g>
      <Slam side="a">
        <Place x={366} y={708} s={1.38} className="bd-run">
          <Ribbon />
          <Kid pose={LEAP} tone={a} hair="pony" />
        </Place>
      </Slam>
      <Slam side="b">
        <Mirror>
          <Place x={366} y={708} s={1.38} className="bd-run" delay={-0.25}>
            <Ribbon />
            <Kid pose={LEAP} tone={b} hair="bun" />
          </Place>
        </Mirror>
      </Slam>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* ชักเย่อ — the stage itself is being ripped apart along the rope        */
/* ------------------------------------------------------------------ */

const ROPE_Y = 608;

const RIP = [
  0, 30, -22, 18, -40, 12, -14, 44, 4, 38, -30, 10, -46, 6, -18, 34, -8, 26,
  -36, 14, 0, 40, -24, 20, -12, 32, -28, 8,
];
function ripEdge(offset: number, sway: number): Pt[] {
  return Array.from({ length: 132 }, (_, i) => {
    const y = TOP + i * 48;
    const pull = 46 * Math.exp(-(((y - ROPE_Y) / 190) ** 2));
    return [
      960 +
        offset +
        Math.sign(offset) * pull +
        RIP[(i * 5 + sway) % RIP.length] * 0.7,
      y,
    ];
  });
}
const RIP_L = ripEdge(-50, 0);
const RIP_R = ripEdge(50, 9);
const RIP_L_IN = ripEdge(-22, 4);
const RIP_R_IN = ripEdge(22, 14);

const STRAIN = rays([960, ROPE_Y], 150, 3200, 100, 260, 19, 0.46);

const PULL: Pose = {
  chest: [-64, -90],
  head: [-88, -170],
  tilt: -12,
  nearArm: [
    [-4, -52],
    [58, -58],
  ],
  farArm: [
    [30, -70],
    [112, -58],
  ],
  nearLeg: [
    [70, 52],
    [116, 142],
    [150, 116],
  ],
  farLeg: [
    [34, 74],
    [38, 160],
    [76, 164],
  ],
};

function Rope() {
  const twist = Array.from({ length: 150 }, (_, i) => {
    const x = -2600 + i * 48;
    return `M${x} 17C${x + 14} 8 ${x + 16} -8 ${x + 34} -17`;
  }).join("");
  return (
    <>
      <path d={`M${-FAR} 0H${FAR * 2}`} stroke={INK} strokeWidth={48} />
      <path d={`M${-FAR} 0H${FAR * 2}`} stroke="#f3dca6" strokeWidth={32} />
      <path d={twist} stroke={INK} strokeWidth={6} fill="none" />
    </>
  );
}

function TugOfWar({ a, b, uid }: SceneProps) {
  const ground = (tone: Tone) => (
    <>
      <path
        d={`M${-FAR} 842H1100V${BOTTOM}H${-FAR}Z`}
        fill={tone.deep}
        stroke={INK}
        strokeWidth={9}
        strokeLinejoin="round"
      />
      {[186, 426, 666].map((x) => (
        <path
          key={x}
          d={`M${x + 150} 862C${x + 90} 878 ${x + 10} 884 ${x - 60} 886C${x} 900 ${x + 100} 896 ${x + 172} 878Z`}
          fill={INK}
        />
      ))}
    </>
  );
  const team = (
    tone: Tone,
    hairs: ("short" | "pony" | "bun")[],
    layer: "body" | "arm",
  ) =>
    hairs.map((hair, i) => (
      <Place
        key={i}
        x={186 + i * 240}
        y={ROPE_Y + 70}
        s={1.18}
        className="bd-heave"
        delay={-0.12 * i}
      >
        <Kid pose={PULL} tone={tone} hair={hair} mood="grit" layer={layer} />
      </Place>
    ));
  const teams = (layer: "body" | "arm") => (
    <>
      {team(a, ["short", "pony", "short"], layer)}
      <Mirror>{team(b, ["bun", "short", "short"], layer)}</Mirror>
    </>
  );
  return (
    <>
      <rect x={-FAR} y={-FAR} width={FAR * 3} height={FAR * 3} fill={INK} />
      <Slam side="a">
        <path
          d={poly([[-FAR, TOP], ...RIP_L_IN, [-FAR, BOTTOM]])}
          fill={PAPER}
        />
        <path d={poly([[-FAR, TOP], ...RIP_L, [-FAR, BOTTOM]])} fill={a.base} />
        <clipPath id={`${uid}-tl`}>
          <path d={poly([[-FAR, TOP], ...RIP_L, [-FAR, BOTTOM]])} />
        </clipPath>
        <g clipPath={`url(#${uid}-tl)`}>
          <path d={STRAIN} fill={a.deep} opacity={0.42} />
          {ground(a)}
        </g>
      </Slam>
      <Slam side="b">
        <path
          d={poly([[FAR * 2, TOP], ...RIP_R_IN, [FAR * 2, BOTTOM]])}
          fill={PAPER}
        />
        <path
          d={poly([[FAR * 2, TOP], ...RIP_R, [FAR * 2, BOTTOM]])}
          fill={b.base}
        />
        <clipPath id={`${uid}-tr`}>
          <path d={poly([[FAR * 2, TOP], ...RIP_R, [FAR * 2, BOTTOM]])} />
        </clipPath>
        <g clipPath={`url(#${uid}-tr)`}>
          <Mirror>
            <path d={STRAIN} fill={b.deep} opacity={0.42} />
            {ground(b)}
          </Mirror>
        </g>
      </Slam>
      <g className="bd-tug">
        {teams("body")}
        <g transform={`translate(0 ${ROPE_Y})`}>
          <Rope />
        </g>
        {teams("arm")}
        {/* centre marker tied on the rope */}
        <g
          transform={`translate(960 ${ROPE_Y})`}
          stroke={INK}
          strokeWidth={10}
          strokeLinejoin="round"
        >
          <path d="M-20 14L-62 172L-24 150L-4 186L8 20Z" fill={YELLOW} />
          <path d="M-4 20L14 190L36 152L72 166L22 12Z" fill={YELLOW} />
          <rect x={-34} y={-36} width={68} height={72} rx={16} fill={YELLOW} />
        </g>
      </g>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* ลอดห่วงควงรู — a tunnel of hoops, colours swapping ring by ring         */
/* ------------------------------------------------------------------ */

const HOOP_C: Pt = [960, 606];
const TUNNEL = [2900, 2300, 1820, 1430, 1120, 880, 690, 540, 415, 310];

function Hoop({
  rx,
  ry,
  color,
  half,
}: {
  rx: number;
  ry: number;
  color: string;
  /** Only the part passing behind / in front of the body. */
  half?: "back" | "front";
}) {
  const d =
    half === "back"
      ? `M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0`
      : half === "front"
        ? `M${rx} 0A${rx} ${ry} 0 0 1 ${-rx} 0`
        : `M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0A${rx} ${ry} 0 0 1 ${-rx} 0Z`;
  return (
    <g fill="none" strokeLinecap={half && "round"}>
      <path d={d} stroke={INK} strokeWidth={33} />
      <path d={d} stroke={color} strokeWidth={19} />
      <path
        d={d}
        stroke={PAPER}
        strokeWidth={19}
        strokeDasharray="26 62"
        strokeLinecap="butt"
      />
    </g>
  );
}

function HoopChain({ a, b, uid }: SceneProps) {
  const [cx, cy] = HOOP_C;
  // Hands meet at shared points, so the chain never breaks.
  const chain = (tone: Tone, hairs: ("short" | "pony" | "bun")[]) => (
    <>
      {/* 1 — done, cheering the chain on */}
      <Place x={120} y={700} s={1.2}>
        <FrontKid
          tone={tone}
          hair={hairs[0]}
          tilt={6}
          left={[
            [-84, -128],
            [-72, -204],
          ]}
          right={[
            [82, -76],
            [125, -104],
          ]}
        />
      </Place>
      {/* 2 — stepping through the hoop */}
      <Place x={420} y={700} s={1.2} className="bd-bob">
        <FrontKid
          tone={tone}
          hair={hairs[1]}
          tilt={-8}
          left={[
            [-82, -76],
            [-125, -104],
          ]}
          right={[
            [84, -90],
            [125, -132],
          ]}
          legs={[
            [-26, 78],
            [-30, 152],
            [66, 34],
            [58, 108],
          ]}
          behind={
            <g transform="translate(6 -8) rotate(-16)">
              <Hoop rx={128} ry={42} color={YELLOW} half="back" />
            </g>
          }
          front={
            <g transform="translate(6 -8) rotate(-16)">
              <Hoop rx={128} ry={42} color={YELLOW} half="front" />
            </g>
          }
        />
      </Place>
      {/* 3 — reaching for the centre hoop */}
      <Place x={720} y={700} s={1.2}>
        <FrontKid
          tone={tone}
          hair={hairs[2]}
          tilt={8}
          left={[
            [-74, -98],
            [-125, -132],
          ]}
          right={[
            [84, -120],
            [106, -196],
          ]}
        />
      </Place>
    </>
  );
  return (
    <>
      <defs>
        <clipPath id={`${uid}-hl`}>
          <rect x={-FAR} y={-FAR} width={FAR + cx} height={FAR * 3} />
        </clipPath>
        <clipPath id={`${uid}-hr`}>
          <rect x={cx} y={-FAR} width={FAR * 2} height={FAR * 3} />
        </clipPath>
      </defs>
      {(["a", "b"] as const).map((side) => {
        const tone = side === "a" ? a : b;
        return (
          <g key={side} clipPath={`url(#${uid}-${side === "a" ? "hl" : "hr"})`}>
            {TUNNEL.map((r, i) => (
              <circle
                key={r}
                cx={cx}
                cy={cy}
                r={r}
                fill={(i % 2 === 0) === (side === "a") ? tone.base : tone.deep}
                stroke={INK}
                strokeWidth={10}
              />
            ))}
          </g>
        );
      })}
      <path d={`M${cx} ${-FAR}V${FAR}`} stroke={INK} strokeWidth={12} />
      <circle
        cx={cx}
        cy={cy}
        r={252}
        fill={PAPER}
        stroke={INK}
        strokeWidth={10}
      />
      <path
        d={rays(HOOP_C, 0, 246, 0, 360, 24, 0.5)}
        fill={YELLOW}
        className="bd-spin"
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      />
      <Slam side="a">{chain(a, ["short", "pony", "short"])}</Slam>
      <Slam side="b">
        <Mirror>{chain(b, ["pony", "short", "bun"])}</Mirror>
      </Slam>
      {/* the hoop both ends are fighting for */}
      <g transform={`translate(${cx} 478)`}>
        <g className="bd-wobble">
          <Hoop rx={120} ry={138} color={YELLOW} />
        </g>
      </g>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* พาบอลข้ามฝั่ง — two banks, one river, and the balls that must cross     */
/* ------------------------------------------------------------------ */

const waveX = (y: number, amp: number, phase: number) =>
  960 + amp * Math.sin((y + phase) / 118);
function bank(offset: number): Pt[] {
  return Array.from({ length: 176 }, (_, i) => {
    const y = TOP + i * 36;
    return [waveX(y, 58, 0) + offset, y];
  });
}
const BANK_L = bank(-120);
const BANK_R = bank(120);
const RIPPLES = [-62, 0, 62]
  .map((o, k) =>
    Array.from({ length: 62 }, (_, i) => {
      const y = TOP + i * 102 + k * 36;
      const x = waveX(y, 58, 0) + o;
      return `M${x - 26} ${y}q13 -17 26 0t26 0`;
    }).join(""),
  )
  .join("");

const PUSH: Pose = {
  chest: [14, -98],
  head: [26, -178],
  tilt: 2,
  nearArm: [
    [74, -100],
    [150, -106],
  ],
  farArm: [
    [84, -118],
    [160, -118],
  ],
  nearLeg: [
    [44, 74],
    [-6, 148],
    [30, 160],
  ],
  farLeg: [
    [-24, 82],
    [-86, 142],
    [-62, 170],
  ],
};
const BACKPEDAL: Pose = {
  chest: [10, -98],
  head: [24, -178],
  tilt: 4,
  nearArm: [
    [74, -96],
    [148, -104],
  ],
  farArm: [
    [80, -116],
    [152, -118],
  ],
  nearLeg: [
    [22, 78],
    [-14, 154],
    [22, 164],
  ],
  farLeg: [
    [74, 36],
    [40, 112],
    [76, 124],
  ],
};

function Ball({ r, p, q }: { r: number; p: string; q: string }) {
  // Beach ball: three visible gores each side of a tilted axis.
  const g = (k1: number, k2: number) =>
    `M0 ${-r}A${Math.abs(k1) * r} ${r} 0 0 ${k1 > 0 ? 1 : 0} 0 ${r}A${Math.abs(k2) * r} ${r} 0 0 ${k2 > 0 ? 0 : 1} 0 ${-r}Z`;
  const w = Math.max(6, r * 0.055);
  return (
    <g transform="rotate(24)">
      <circle r={r} fill={PAPER} />
      <path d={g(-1, -0.62)} fill={p} />
      <path d={g(-0.2, 0.32)} fill={q} />
      <path d={g(0.74, 1)} fill={p} />
      <g fill="none" stroke={INK} strokeWidth={w}>
        <path d={g(-0.62, -0.2)} />
        <path d={g(0.32, 0.74)} />
        <circle r={r} strokeWidth={w * 1.5} />
      </g>
      <ellipse cy={-r * 0.96} rx={r * 0.17} ry={r * 0.09} fill={INK} />
      <path
        d={`M${-r * 0.72} ${-r * 0.3}A${r * 0.8} ${r * 0.8} 0 0 1 ${-r * 0.38} ${-r * 0.68}`}
        stroke={PAPER}
        strokeWidth={r * 0.1}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

const WATER = "#c3e6fc";
const SAND = dotTile(58, 0, 232, (x) => (x % 116 < 30 ? 9 : 4));

function BallCarry({ a, b }: SceneProps) {
  const pair = (tone: Tone, h1: "short" | "pony" | "bun", h2: typeof h1) => (
    <Place x={262} y={676} s={1.34} className="bd-hop">
      <Kid pose={PUSH} tone={tone} hair={h1} />
      <g transform="translate(212 0) scale(-1 1)">
        <Kid
          pose={BACKPEDAL}
          tone={tone}
          hair={h2}
          held={
            <g transform="translate(106 -48)">
              <Ball r={64} p={YELLOW} q={tone.light} />
            </g>
          }
        />
      </g>
    </Place>
  );
  const land = (tone: Tone) => (
    <>
      <Dots tile={SAND} color={tone.deep} opacity={0.34} x1={760} />
      <ellipse cx={398} cy={896} rx={330} ry={32} fill={tone.deep} />
    </>
  );
  return (
    <>
      <rect x={-FAR} y={-FAR} width={FAR * 3} height={FAR * 3} fill={INK} />
      <rect x={760} y={-FAR} width={400} height={FAR * 3} fill={WATER} />
      <path
        d={RIPPLES}
        fill="none"
        stroke={INK}
        strokeWidth={8}
        strokeLinecap="round"
        className="bd-flow"
      />
      <Slam side="a">
        <path
          d={poly([[-FAR, TOP], ...BANK_L, [-FAR, BOTTOM]])}
          fill={a.base}
          stroke={INK}
          strokeWidth={14}
        />
        {land(a)}
      </Slam>
      <Slam side="b">
        <path
          d={poly([[FAR * 2, TOP], ...BANK_R, [FAR * 2, BOTTOM]])}
          fill={b.base}
          stroke={INK}
          strokeWidth={14}
        />
        <Mirror>{land(b)}</Mirror>
      </Slam>
      <g transform="translate(960 580)">
        <g className="bd-roll">
          <Ball r={186} p={a.base} q={b.base} />
        </g>
      </g>
      <Slam side="a">{pair(a, "short", "pony")}</Slam>
      <Slam side="b">
        <Mirror>{pair(b, "bun", "short")}</Mirror>
      </Slam>
    </>
  );
}

export const SCENES: Record<
  BackdropId,
  (props: SceneProps) => React.JSX.Element
> = {
  "relay-boys": RelayBoys,
  "relay-girls": RelayGirls,
  "tug-of-war": TugOfWar,
  "hoop-chain": HoopChain,
  "ball-carry": BallCarry,
};
