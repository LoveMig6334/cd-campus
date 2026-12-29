// Geometry helpers for the backdrop artwork. Pure string/number maths.

export type Pt = readonly [number, number];

const f = (n: number) => String(Math.round(n * 10) / 10);

/** Outline of a limb: two circles joined by their outer tangents. */
export function limb(a: Pt, ra: number, b: Pt, rb: number): string {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const phi = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  const at = (c: Pt, r: number, t: number) =>
    `${f(c[0] + r * Math.cos(t))} ${f(c[1] + r * Math.sin(t))}`;
  const bigB = phi > Math.PI / 2 ? 1 : 0;
  return [
    `M${at(a, ra, ang + phi)}`,
    `L${at(b, rb, ang + phi)}`,
    `A${rb} ${rb} 0 ${bigB} 0 ${at(b, rb, ang - phi)}`,
    `L${at(a, ra, ang - phi)}`,
    `A${ra} ${ra} 0 ${1 - bigB} 0 ${at(a, ra, ang + phi)}Z`,
  ].join("");
}

export function lerp(a: Pt, b: Pt, t: number): Pt {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/** Stripe across a limb, between two fractions of its length. */
export function band(
  a: Pt,
  ra: number,
  b: Pt,
  rb: number,
  from: number,
  to: number,
): string {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n: Pt = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  const edge = (t: number, side: 1 | -1): Pt => {
    const c = lerp(a, b, t);
    const r = (ra + (rb - ra) * t) * side;
    return [c[0] + n[0] * r, c[1] + n[1] * r];
  };
  return poly([edge(from, 1), edge(from, -1), edge(to, -1), edge(to, 1)]);
}

export function poly(points: readonly Pt[]): string {
  return `M${points.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z`;
}

export type DotTile = {
  d: string;
  x: number;
  width: number;
  height: number;
  /** True when the tile is a small motif that also repeats sideways. */
  repeatX: boolean;
};

/**
 * Two staggered halftone rows whose dot size depends on x only, so the pair
 * can repeat down a screen of any height.
 */
export function dotTile(
  step: number,
  x0: number,
  x1: number,
  radius: (x: number) => number,
): DotTile {
  const rowH = step * 0.866;
  const repeatX = x1 - x0 < 1000;
  let d = "";
  for (const row of [0, 1]) {
    for (let x = x0 + step * (row ? 0.75 : 0.25); x < x1; x += step) {
      const r = radius(x);
      if (r < 1) continue;
      // Coordinates are relative to the pattern's own origin at x0.
      d += `M${f(x - x0 - r)} ${f(rowH * (row + 0.5))}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
    }
  }
  return { d, x: x0, width: x1 - x0, height: rowH * 2, repeatX };
}

/** Wedges fanning out from a centre, between two angles (degrees). */
export function rays(
  c: Pt,
  inner: number,
  outer: number,
  from: number,
  to: number,
  count: number,
  fill = 0.42,
): string {
  const step = (to - from) / count;
  let d = "";
  for (let i = 0; i < count; i++) {
    const t = ((from + step * (i + 0.5)) * Math.PI) / 180;
    const w = ((step * fill) / 2 / 180) * Math.PI;
    d += poly([
      [c[0] + inner * Math.cos(t), c[1] + inner * Math.sin(t)],
      [c[0] + outer * Math.cos(t - w), c[1] + outer * Math.sin(t - w)],
      [c[0] + outer * Math.cos(t + w), c[1] + outer * Math.sin(t + w)],
    ]);
  }
  return d;
}
