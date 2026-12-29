import { describe, expect, it } from "vitest";
import { readScore, standings } from "./results";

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
