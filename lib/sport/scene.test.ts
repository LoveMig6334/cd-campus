import { describe, expect, it } from "vitest";
import {
  boardConfigValue,
  FADE,
  parseBoardConfig,
  parseScene,
  parseTransition,
  sceneKey,
  type BoardConfig,
} from "./scene";

const backdrop = {
  kind: "backdrop",
  event: "tug-of-war",
  pair: { a: "pink", b: "green" },
} as const;

describe("parseScene", () => {
  it("accepts every kind of scene", () => {
    expect(parseScene({ kind: "idle" })).toEqual({ kind: "idle" });
    expect(parseScene({ kind: "closing" })).toEqual({ kind: "closing" });
    expect(parseScene({ kind: "match" })).toEqual({ kind: "match" });
    expect(parseScene(backdrop)).toEqual(backdrop);
  });

  it("rejects incomplete or invalid scenes", () => {
    for (const bad of [
      null,
      "idle",
      [],
      { kind: "other" },
      { kind: "backdrop" },
      { ...backdrop, event: "chess" },
      { ...backdrop, pair: { a: "pink" } },
      { ...backdrop, pair: { a: "pink", b: "pink" } },
      { ...backdrop, pair: { a: "red", b: "blue" } },
    ]) {
      expect(parseScene(bad)).toBeNull();
    }
  });
});

describe("results scene", () => {
  const podium = {
    kind: "results",
    step: "podium",
    scores: { green: 11, purple: 8, orange: 11, pink: 17 },
    from: 1,
  } as const;

  it("accepts both cues", () => {
    expect(parseScene(podium)).toEqual(podium);
    expect(parseScene({ kind: "results", step: "intro" })).toEqual({
      kind: "results",
      step: "intro",
    });
  });

  it("drops scores from the intro so they can't leak early", () => {
    expect(parseScene({ ...podium, step: "intro" })).toEqual({
      kind: "results",
      step: "intro",
    });
  });

  it("rejects missing or invalid scores", () => {
    const { scores } = podium;
    for (const bad of [
      { ...podium, scores: undefined },
      { ...podium, scores: { ...scores, pink: "17" } },
      { ...podium, scores: { ...scores, pink: -1 } },
      { ...podium, scores: { green: 1, purple: 2, orange: 3 } },
      { ...podium, from: 2 },
      { ...podium, step: "other" },
    ]) {
      expect(parseScene(bad)).toBeNull();
    }
  });

  it("gives each cue and score line its own key", () => {
    const keys = [
      sceneKey({ kind: "results", step: "intro" }),
      sceneKey(podium),
      sceneKey({ ...podium, from: 4 }),
      sceneKey({ ...podium, scores: { ...podium.scores, pink: 18 } }),
    ];
    expect(new Set(keys).size).toBe(4);
  });
});

describe("parseTransition", () => {
  it("only accepts known kinds and speeds", () => {
    expect(parseTransition({ kind: "clash", ms: 400 })).toEqual({
      kind: "clash",
      ms: 400,
    });
    expect(parseTransition({ kind: "clash", ms: 99999 })).toBeNull();
    expect(parseTransition({ kind: "spin", ms: 400 })).toBeNull();
    expect(parseTransition(undefined)).toBeNull();
  });
});

describe("parseBoardConfig", () => {
  it("round-trips what the console writes", () => {
    const config: BoardConfig = {
      scene: backdrop,
      transition: { kind: "slide", ms: 1400 },
      rest: { kind: "closing" },
    };
    expect(parseBoardConfig(boardConfigValue(config))).toEqual(config);
  });

  it("reads rows from before scenes existed", () => {
    expect(parseBoardConfig({ mode: "idle" }).scene).toEqual({ kind: "idle" });
    expect(parseBoardConfig({ mode: "match" }).scene).toEqual({
      kind: "match",
    });
  });

  it("falls back to following the match for missing or malformed rows", () => {
    for (const v of [null, undefined, "idle", [], {}, { mode: "bogus" }]) {
      expect(parseBoardConfig(v)).toEqual({
        scene: { kind: "match" },
        transition: FADE,
        rest: { kind: "idle" },
      });
    }
  });

  it("rests on the holding screen that is on air", () => {
    expect(
      parseBoardConfig({ scene: { kind: "closing" }, rest: "idle" }).rest,
    ).toEqual({ kind: "closing" });
  });

  it("tells an older kiosk build to hide the match behind other scenes", () => {
    expect(
      boardConfigValue({
        scene: backdrop,
        transition: FADE,
        rest: { kind: "idle" },
      }).mode,
    ).toBe("idle");
  });
});

describe("sceneKey", () => {
  it("changes with the pair, including its order", () => {
    const flipped = { ...backdrop, pair: { a: "green", b: "pink" } } as const;
    expect(sceneKey(backdrop)).not.toBe(sceneKey(flipped));
  });
});
