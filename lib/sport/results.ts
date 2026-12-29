import { HOUSE_ORDER } from "./backdrop";
import type { House } from "@/lib/types";

export type HouseScores = Record<House, number>;
export type Standing = { house: House; score: number; rank: number };

const MAX_SCORE = 99999;

export function isScore(v: unknown): v is number {
  return (
    Number.isInteger(v) && (v as number) >= 0 && (v as number) <= MAX_SCORE
  );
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
  })).sort((a, b) => a.rank - b.rank);
}
