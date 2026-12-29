import { describe, expect, it } from "vitest";
import { DEFAULT_PAIR, HOUSE_ORDER, parsePair, pickHouse } from "./backdrop";

describe("pickHouse", () => {
  it("replaces the house on one side", () => {
    expect(pickHouse({ a: "green", b: "orange" }, "a", "pink")).toEqual({
      a: "pink",
      b: "orange",
    });
  });

  it("swaps sides when the other side already has that house", () => {
    expect(pickHouse({ a: "green", b: "orange" }, "a", "orange")).toEqual({
      a: "orange",
      b: "green",
    });
  });

  it("never yields the same house twice", () => {
    for (const a of HOUSE_ORDER)
      for (const b of HOUSE_ORDER.filter((h) => h !== a))
        for (const side of ["a", "b"] as const)
          for (const h of HOUSE_ORDER) {
            const next = pickHouse({ a, b }, side, h);
            expect(next.a).not.toBe(next.b);
            expect(next[side]).toBe(h);
          }
  });
});

describe("parsePair", () => {
  it("reads a valid pair", () => {
    expect(parsePair("pink", "purple")).toEqual({ a: "pink", b: "purple" });
  });

  it("falls back to a valid pair for missing, bad or repeated input", () => {
    expect(parsePair(undefined, undefined)).toEqual(DEFAULT_PAIR);
    for (const [a, b] of [
      ["orange", undefined],
      [undefined, "green"],
      ["pink", "pink"],
      ["red", "blue"],
      [["green"], "green"],
    ]) {
      const p = parsePair(a, b);
      expect(HOUSE_ORDER).toContain(p.a);
      expect(HOUSE_ORDER).toContain(p.b);
      expect(p.a).not.toBe(p.b);
    }
  });
});
