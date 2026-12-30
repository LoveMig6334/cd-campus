import { HOUSE_ORDER } from "./backdrop";
import type { House } from "@/lib/types";

export type HouseScores = Record<House, number>;
/** `slot` is the column, 0–3 from the left; tied houses share a rank only. */
export type Standing = {
  house: House;
  score: number;
  rank: number;
  slot: number;
};

const MAX_SCORE = 99999;

export function isScore(v: unknown): v is number {
  return (
    Number.isInteger(v) && (v as number) >= 0 && (v as number) <= MAX_SCORE
  );
}

/** The rows the board may show; strict, null when anything is off. */
export function parseRows(value: unknown): Standing[] | null {
  if (!Array.isArray(value) || value.length > 4) return null;
  const rows: Standing[] = [];
  for (const v of value as Partial<Standing>[]) {
    const { house, score, rank, slot } = v ?? {};
    if (!HOUSE_ORDER.includes(house as House) || !isScore(score)) return null;
    if (![1, 2, 3, 4].includes(rank as number)) return null;
    if (![0, 1, 2, 3].includes(slot as number)) return null;
    if (rows.some((r) => r.house === house || r.slot === slot)) return null;
    rows.push({ house, score, rank, slot } as Standing);
  }
  return rows;
}

/** Text typed by the operator; blank or anything but a whole number is null. */
export function readScore(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const n = Number(text);
  return isScore(n) ? n : null;
}

/** Best first. Equal scores share a rank and the next one is skipped: 1 2 2 4. */
export function standings(scores: HouseScores): Standing[] {
  return HOUSE_ORDER.map((house) => ({
    house,
    score: scores[house],
    rank: 1 + HOUSE_ORDER.filter((h) => scores[h] > scores[house]).length,
  }))
    .sort((a, b) => a.rank - b.rank)
    .map((s, slot) => ({ ...s, slot }));
}
