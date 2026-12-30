import { findBackdrop, HOUSE_ORDER, type HousePair } from "./backdrop";
import type { BackdropId } from "./backdrop";
import { parseRows, type Standing } from "./results";
import type { House, MatchView } from "@/lib/types";

/** Holding screens: the everyday one and the closing-day one. */
export type RestScene = { kind: "idle" } | { kind: "closing" };

/**
 * Final standings: a title, then the columns, opened one rank at a time. Only
 * what has been revealed is sent: the config row is publicly readable, so
 * everything still secret stays in the console.
 */
export type ResultsScene =
  | { kind: "results"; step: "intro" }
  | {
      kind: "results";
      step: "podium";
      /** Revealed so far; the other columns show a question mark. */
      rows: Standing[];
      /** Rank the console offers first. */
      from: 1 | 4;
    };

/**
 * What the hall board (/scoreboard) shows, and how it got there. Chosen in
 * /console/display and persisted in site_config under `scoreboard_display`.
 * Matches are never touched by this: "match" merely lets the board follow
 * whichever match is open.
 */
export type Scene =
  | RestScene
  | { kind: "match" }
  | ResultsScene
  | { kind: "backdrop"; event: BackdropId; pair: HousePair };

export const TRANSITION_KINDS = ["cut", "fade", "slide", "clash"] as const;
export type TransitionKind = (typeof TRANSITION_KINDS)[number];
export const TRANSITION_SPEEDS = [400, 800, 1400] as const;
export type Transition = {
  kind: TransitionKind;
  ms: (typeof TRANSITION_SPEEDS)[number];
};

export type BoardConfig = {
  scene: Scene;
  transition: Transition;
  /** Holding screen used when no match is left to follow: the last one sent. */
  rest: RestScene;
};

export const BOARD_CONFIG_KEY = "scoreboard_display";
export const FADE: Transition = { kind: "fade", ms: 800 };

type Fields = Record<string, unknown>;
const fields = (v: unknown): Fields | null =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Fields)
    : null;

const isHouse = (v: unknown): v is House => HOUSE_ORDER.includes(v as House);

/** Strict: anything that isn't a complete, valid scene is null. */
export function parseScene(value: unknown): Scene | null {
  const v = fields(value);
  if (!v) return null;
  if (v.kind === "idle" || v.kind === "closing" || v.kind === "match") {
    return { kind: v.kind };
  }
  if (v.kind === "results") return parseResults(v);
  if (v.kind !== "backdrop" || typeof v.event !== "string") return null;
  const event = findBackdrop(v.event);
  const pair = fields(v.pair);
  if (!event || !pair || !isHouse(pair.a) || !isHouse(pair.b)) return null;
  if (pair.a === pair.b) return null;
  return {
    kind: "backdrop",
    event: event.id,
    pair: { a: pair.a, b: pair.b },
  };
}

function parseResults(v: Fields): ResultsScene | null {
  if (v.step === "intro") return { kind: "results", step: "intro" };
  const rows = parseRows(v.rows);
  if (v.step !== "podium" || !rows || (v.from !== 1 && v.from !== 4)) {
    return null;
  }
  return { kind: "results", step: "podium", rows, from: v.from };
}

export function parseTransition(value: unknown): Transition | null {
  const v = fields(value);
  const kind = TRANSITION_KINDS.find((k) => k === v?.kind);
  const ms = TRANSITION_SPEEDS.find((s) => s === v?.ms);
  return kind && ms ? { kind, ms } : null;
}

export function isRest(scene: Scene): scene is RestScene {
  return scene.kind === "idle" || scene.kind === "closing";
}

/** Rows written before scenes existed hold only `{ mode: "match" | "idle" }`. */
export function parseBoardConfig(value: unknown): BoardConfig {
  const v = fields(value);
  const lastRest = v?.rest === "closing" ? "closing" : "idle";
  const scene = parseScene(v?.scene) ?? {
    kind: v?.mode === "idle" ? lastRest : "match",
  };
  return {
    scene,
    transition: parseTransition(v?.transition) ?? FADE,
    rest: isRest(scene) ? scene : { kind: lastRest },
  };
}

/** `mode` is kept so a kiosk still running an older build stays sensible. */
export function boardConfigValue({ scene, transition, rest }: BoardConfig) {
  return {
    mode: scene.kind === "match" ? "match" : "idle",
    scene,
    transition,
    rest: rest.kind,
  };
}

/** Same key = same picture. */
export function sceneKey(scene: Scene): string {
  if (scene.kind === "backdrop") {
    return `${scene.event}:${scene.pair.a}:${scene.pair.b}`;
  }
  if (scene.kind === "results") {
    if (scene.step === "intro") return "results:intro";
    const rows = [...scene.rows].sort((a, b) => a.slot - b.slot);
    return `results:${rows.map((r) => `${r.slot}.${r.house}.${r.rank}.${r.score}`).join(":")}`;
  }
  return scene.kind;
}

/** The clash closes, holds and reopens, so it runs longer than a fade. */
export function transitionMs({ kind, ms }: Transition): number {
  return kind === "cut" ? 0 : kind === "clash" ? ms * 1.6 : ms;
}

/** A match is open from the moment it's created until it ends. */
export function isMatchOpen(match: MatchView | null): match is MatchView {
  return (
    match !== null &&
    (match.status === "scheduled" ||
      match.status === "live" ||
      match.status === "paused")
  );
}
