import type { ReactNode } from "react";
import {
  band,
  lerp,
  limb,
  poly,
  type Pt,
} from "@/components/scoreboard/backdrop/draw";

export type Tone = { base: string; deep: string; light: string };

export const INK = "#15151a";
export const PAPER = "#ffffff";
export const YELLOW = "#fff100";
const SKIN = "#ffe2c2";
const OUT = 13;

type Part = { d: string; fill: string };

/** Parts share one ink outline, so joints don't show seams. */
function Inked({ parts }: { parts: Part[] }) {
  return (
    <>
      <path
        d={parts.map((p) => p.d).join("")}
        fill={INK}
        stroke={INK}
        strokeWidth={OUT}
        strokeLinejoin="round"
      />
      {parts.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} />
      ))}
    </>
  );
}

function armParts(shoulder: Pt, [elbow, hand]: Bend2, tone: Tone): Part[] {
  return [
    { d: limb(shoulder, 17, elbow, 13), fill: SKIN },
    { d: limb(elbow, 13, hand, 11), fill: SKIN },
    { d: limb(hand, 14, hand, 14), fill: SKIN },
    { d: limb(shoulder, 21, lerp(shoulder, elbow, 0.55), 20), fill: tone.deep },
  ];
}

function legParts(hip: Pt, [knee, ankle, toe]: Bend3): Part[] {
  return [
    { d: limb(hip, 26, knee, 18), fill: SKIN },
    { d: limb(knee, 18, ankle, 12), fill: SKIN },
    { d: limb(lerp(knee, ankle, 0.72), 14, ankle, 13), fill: PAPER },
    { d: limb(ankle, 15, toe, 11), fill: YELLOW },
    { d: limb(hip, 30, lerp(hip, knee, 0.62), 27), fill: PAPER },
  ];
}

type Bend2 = readonly [Pt, Pt];
type Bend3 = readonly [Pt, Pt, Pt];

export type Pose = {
  chest: Pt;
  head: Pt;
  tilt?: number;
  /** elbow, hand */
  nearArm: Bend2;
  farArm: Bend2;
  /** knee, ankle, toe */
  nearLeg: Bend3;
  farLeg: Bend3;
};

export type Hair = "short" | "pony" | "bun";
export type Mood = "smile" | "grit";

function SideHead({
  hair,
  tone,
  mood,
}: {
  hair: Hair;
  tone: Tone;
  mood: Mood;
}) {
  return (
    <>
      {hair === "pony" && (
        <path
          d="M-30 -22C-70 -52 -112 -30 -138 6C-116 0 -108 4 -104 22C-84 4 -56 4 -34 6Z"
          fill={INK}
          stroke={INK}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      )}
      {hair === "bun" && <circle cx={-34} cy={-40} r={22} fill={INK} />}
      {/* headband tails */}
      <path
        d="M-38 -14C-62 -20 -74 -6 -96 -16L-90 2C-72 8 -60 -2 -38 0Z"
        fill={tone.light}
        stroke={INK}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <circle r={42} fill={SKIN} stroke={INK} strokeWidth={7} />
      <path
        d="M-42 10C-54 -44 -14 -62 14 -52C34 -46 42 -30 40 -14C24 -24 4 -22 -8 -14C-8 2 -14 14 -20 26C-32 26 -40 20 -42 10Z"
        fill={INK}
      />
      <path
        d="M-43 -8C-20 -26 18 -30 43 -14"
        fill="none"
        stroke={INK}
        strokeWidth={21}
      />
      <path
        d="M-43 -8C-20 -26 18 -30 43 -14"
        fill="none"
        stroke={tone.light}
        strokeWidth={11}
        strokeLinecap="round"
      />
      <circle cx={-12} cy={10} r={9} fill={SKIN} stroke={INK} strokeWidth={5} />
      <ellipse cx={24} cy={5} rx={5} ry={8} fill={INK} />
      {mood === "smile" ? (
        <path
          d="M12 23C20 32 30 30 34 21Z"
          fill={PAPER}
          stroke={INK}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      ) : (
        <>
          <path
            d="M10 19L36 15V25L13 30Z"
            fill={PAPER}
            stroke={INK}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <path d="M22 18V28M30 17V26" stroke={INK} strokeWidth={3} />
        </>
      )}
    </>
  );
}

/** Side-on athlete facing right; hip at 0,0, about 400 units tall. */
export function Kid({
  pose,
  tone,
  hair = "short",
  mood = "smile",
  layer,
  held,
}: {
  pose: Pose;
  tone: Tone;
  hair?: Hair;
  mood?: Mood;
  /** Draw only the near arm, or all but it, to sandwich a shared prop. */
  layer?: "body" | "arm";
  /** Drawn between the body and the near arm (rope, ball…). */
  held?: ReactNode;
}) {
  const hip: Pt = [0, 0];
  const { chest } = pose;
  const head = lerp(chest, pose.head, 1.1);
  const neck = lerp(chest, head, 0.5);
  const shoulder = lerp(chest, head, 0.12);
  const nearArm = <Inked parts={armParts(shoulder, pose.nearArm, tone)} />;
  if (layer === "arm") return nearArm;
  return (
    <g>
      <Inked parts={armParts(shoulder, pose.farArm, tone)} />
      <Inked parts={legParts(hip, pose.farLeg)} />
      <Inked parts={[{ d: limb(neck, 14, head, 14), fill: SKIN }]} />
      <Inked parts={legParts(hip, pose.nearLeg)} />
      <Inked
        parts={[
          { d: limb(chest, 36, hip, 30), fill: tone.deep },
          { d: band(chest, 36, hip, 30, 0.34, 0.6), fill: tone.light },
        ]}
      />
      <g
        transform={`translate(${head[0]} ${head[1]}) rotate(${pose.tilt ?? 0})`}
      >
        <SideHead hair={hair} tone={tone} mood={mood} />
      </g>
      {held}
      {layer !== "body" && nearArm}
    </g>
  );
}

function FrontHead({ hair, tone }: { hair: Hair; tone: Tone }) {
  return (
    <>
      {hair === "pony" && (
        <path
          d="M-40 -20C-78 -10 -76 34 -62 52C-50 40 -46 20 -40 10ZM40 -20C78 -10 76 34 62 52C50 40 46 20 40 10Z"
          fill={INK}
        />
      )}
      {hair === "bun" && <circle cy={-54} r={22} fill={INK} />}
      <circle r={42} fill={SKIN} stroke={INK} strokeWidth={7} />
      <path
        d="M-43 4C-52 -44 -20 -58 0 -56C22 -58 52 -44 43 4C36 -8 30 -16 20 -22C6 -14 -18 -16 -30 -20C-36 -14 -40 -6 -43 4Z"
        fill={INK}
      />
      <path
        d="M-42 -12C-20 -26 20 -26 42 -12"
        fill="none"
        stroke={INK}
        strokeWidth={21}
      />
      <path
        d="M-42 -12C-20 -26 20 -26 42 -12"
        fill="none"
        stroke={tone.light}
        strokeWidth={11}
        strokeLinecap="round"
      />
      <ellipse cx={-15} cy={6} rx={5} ry={7} fill={INK} />
      <ellipse cx={15} cy={6} rx={5} ry={7} fill={INK} />
      <path
        d="M-13 18C-7 32 7 32 13 18Z"
        fill={PAPER}
        stroke={INK}
        strokeWidth={5}
        strokeLinejoin="round"
      />
    </>
  );
}

/** Front-on kid with both arms out, for the hand-in-hand chain. */
export function FrontKid({
  tone,
  hair = "short",
  left,
  right,
  legs = [
    [-24, 78],
    [-28, 152],
    [24, 78],
    [28, 152],
  ],
  tilt = 0,
  behind,
  front,
}: {
  tone: Tone;
  hair?: Hair;
  /** Bent arms: elbow, hand */
  left: Bend2;
  right: Bend2;
  /** left knee, left ankle, right knee, right ankle */
  legs?: readonly [Pt, Pt, Pt, Pt];
  tilt?: number;
  behind?: ReactNode;
  front?: ReactNode;
}) {
  const [lk, la, rk, ra] = legs;
  return (
    <g>
      {behind}
      <Inked parts={legParts([-14, 0], [lk, la, [la[0] - 24, la[1] + 8]])} />
      <Inked parts={legParts([14, 0], [rk, ra, [ra[0] + 24, ra[1] + 8]])} />
      <Inked parts={[{ d: limb([0, -110], 14, [0, -150], 14), fill: SKIN }]} />
      <Inked parts={armParts([-30, -104], left, tone)} />
      <Inked parts={armParts([30, -104], right, tone)} />
      <Inked
        parts={[
          { d: limb([-18, -92], 32, [-10, -6], 28), fill: tone.deep },
          { d: limb([18, -92], 32, [10, -6], 28), fill: tone.deep },
          {
            d: poly([
              [-46.5, -66],
              [46.5, -66],
              [42.8, -38],
              [-42.8, -38],
            ]),
            fill: tone.light,
          },
        ]}
      />
      <g transform={`translate(0 -178) rotate(${tilt})`}>
        <FrontHead hair={hair} tone={tone} />
      </g>
      {front}
    </g>
  );
}
