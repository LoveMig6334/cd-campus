import type { House } from "@/lib/types";

/** Sports-day events that get a hall backdrop before the match goes live. */
export const BACKDROP_EVENTS = [
  {
    id: "relay-boys",
    th: "วิ่งเปรี้ยว",
    division: "ชาย",
    en: "Boys' tag relay",
  },
  {
    id: "relay-girls",
    th: "วิ่งเปรี้ยว",
    division: "หญิง",
    en: "Girls' tag relay",
  },
  { id: "tug-of-war", th: "ชักเย่อ", division: null, en: "Tug of war" },
  {
    id: "hoop-chain",
    th: "ลอดห่วงควงรู",
    division: null,
    en: "Hoop chain relay",
  },
  {
    id: "ball-carry",
    th: "พาบอลข้ามฝั่ง",
    division: null,
    en: "Ball carry crossing",
  },
] as const;

export type BackdropEvent = (typeof BACKDROP_EVENTS)[number];
export type BackdropId = BackdropEvent["id"];

export function findBackdrop(id: string): BackdropEvent | undefined {
  return BACKDROP_EVENTS.find((e) => e.id === id);
}

export const HOUSE_ORDER: readonly House[] = [
  "green",
  "purple",
  "orange",
  "pink",
];

export const HOUSE_TH: Record<House, string> = {
  green: "เขียว",
  purple: "ม่วง",
  orange: "แสด",
  pink: "ชมพู",
};

/** Darker / lighter companions of HOUSE_HEX, for depth inside the artwork. */
export const HOUSE_DEEP: Record<House, string> = {
  green: "#17683b",
  purple: "#4f2796",
  orange: "#b04a0a",
  pink: "#a3164f",
};
export const HOUSE_LIGHT: Record<House, string> = {
  green: "#a4e6be",
  purple: "#d6c1fa",
  orange: "#ffd0a3",
  pink: "#ffbcd8",
};

export type Side = "a" | "b";
export type HousePair = { a: House; b: House };

export const DEFAULT_PAIR: HousePair = { a: "green", b: "orange" };

/**
 * Put a house on one side. Picking the house already on the other side swaps
 * the two, so a pair can never be the same house twice.
 */
export function pickHouse(pair: HousePair, side: Side, house: House) {
  const other: Side = side === "a" ? "b" : "a";
  if (pair[side] === house) return pair;
  const next: HousePair = { ...pair, [side]: house };
  if (pair[other] === house) next[other] = pair[side];
  return next;
}

function isHouse(v: unknown): v is House {
  return HOUSE_ORDER.includes(v as House);
}

/** Read `?a=green&b=pink`; anything missing or invalid gets a valid house. */
export function parsePair(a: unknown, b: unknown): HousePair {
  const left = isHouse(a) ? a : null;
  const right = isHouse(b) && b !== left ? b : null;
  const free = (taken: House | null, fallback: House) =>
    taken === fallback ? HOUSE_ORDER.find((h) => h !== taken)! : fallback;
  if (left) return { a: left, b: right ?? free(left, DEFAULT_PAIR.b) };
  if (right) return { a: free(right, DEFAULT_PAIR.a), b: right };
  return DEFAULT_PAIR;
}

export function pairQuery(pair: HousePair): string {
  return `?a=${pair.a}&b=${pair.b}`;
}
