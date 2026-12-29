import { findBackdrop, HOUSE_ORDER, type HousePair } from "./backdrop";
import type { BackdropId } from "./backdrop";
import type { House, MatchView } from "@/lib/types";

/**
 * What the hall board (/scoreboard) shows, and how it got there. Chosen in
 * /console/display and persisted in site_config under `scoreboard_display`.
 * Matches are never touched by this: "match" merely lets the board follow
 * whichever match is open.
 */
export type Scene =
  | { kind: "idle" }
  | { kind: "match" }
  | { kind: "backdrop"; event: BackdropId; pair: HousePair };

export const TRANSITION_KINDS = ["cut", "fade", "slide", "clash"] as const;
export type TransitionKind = (typeof TRANSITION_KINDS)[number];
export const TRANSITION_SPEEDS = [400, 800, 1400] as const;
export type Transition = {
  kind: TransitionKind;
  ms: (typeof TRANSITION_SPEEDS)[number];
};

export type BoardConfig = { scene: Scene; transition: Transition };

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
  if (v.kind === "idle" || v.kind === "match") return { kind: v.kind };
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

export function parseTransition(value: unknown): Transition | null {
  const v = fields(value);
  const kind = TRANSITION_KINDS.find((k) => k === v?.kind);
  const ms = TRANSITION_SPEEDS.find((s) => s === v?.ms);
  return kind && ms ? { kind, ms } : null;
}

/** Rows written before scenes existed hold only `{ mode: "match" | "idle" }`. */
export function parseBoardConfig(value: unknown): BoardConfig {
  const v = fields(value);
  return {
    scene: parseScene(v?.scene) ?? {
      kind: v?.mode === "idle" ? "idle" : "match",
    },
    transition: parseTransition(v?.transition) ?? FADE,
  };
}

/** `mode` is kept so a kiosk still running the previous build stays sensible. */
export function boardConfigValue({ scene, transition }: BoardConfig) {
  return {
    mode: scene.kind === "match" ? "match" : "idle",
    scene,
    transition,
  };
}

/** Same key = same picture; the board only transitions when it changes. */
export function sceneKey(scene: Scene): string {
  return scene.kind === "backdrop"
    ? `${scene.event}:${scene.pair.a}:${scene.pair.b}`
    : scene.kind;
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
