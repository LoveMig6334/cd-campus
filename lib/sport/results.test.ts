import { describe, expect, it } from "vitest";
import { parseRows, readScore, standings } from "./results";

const ranks = (green: number, purple: number, orange: number, pink: number) =>
  standings({ green, purple, orange, pink }).map((s) => [s.house, s.rank]);

describe("standings", () => {
  it("orders houses from first to last", () => {
    expect(ranks(10, 40, 20, 30)).toEqual([
      ["purple", 1],
      ["pink", 2],
      ["orange", 3],
      ["green", 4],
    ]);
  });

  it("shares a rank on equal scores and skips the next", () => {
    expect(ranks(11, 8, 11, 17)).toEqual([
      ["pink", 1],
      ["green", 2],
      ["orange", 2],
      ["purple", 4],
    ]);
    expect(ranks(5, 5, 5, 5).map(([, r]) => r)).toEqual([1, 1, 1, 1]);
  });
});

describe("readScore", () => {
  it("accepts whole numbers only", () => {
    expect(readScore(" 120 ")).toBe(120);
    expect(readScore("0")).toBe(0);
    for (const bad of ["", "-1", "1.5", "1e3", "abc", "100000"]) {
      expect(readScore(bad)).toBeNull();
    }
  });
});

describe("parseRows", () => {
  const all = standings({ green: 11, purple: 8, orange: 11, pink: 17 });

  it("accepts any subset, so ranks can be revealed one by one", () => {
    expect(parseRows([])).toEqual([]);
    expect(parseRows([all[2]])).toEqual([all[2]]);
    expect(parseRows(all)).toEqual(all);
  });

  it("rejects malformed or repeated rows", () => {
    for (const bad of [
      null,
      {},
      [null],
      [...all, all[0]],
      [all[0], all[0]],
      [all[0], { ...all[1], slot: 0 }],
      [{ ...all[0], score: "17" }],
      [{ ...all[0], rank: 5 }],
      [{ ...all[0], house: "red" }],
    ]) {
      expect(parseRows(bad)).toBeNull();
    }
  });
});
