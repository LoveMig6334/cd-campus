"use client";

import { useSyncExternalStore } from "react";
import type { House } from "@/lib/types";
import { HOUSE_ORDER } from "@/lib/sport/backdrop";

export type TypedScores = Partial<Record<House, string>>;

/** Scores typed over the recorded ones. Unrevealed ranks exist nowhere else,
 *  so they must survive a reload in the middle of the announcement — but not
 *  the tab, or rehearsal numbers could turn up on the day. */
const KEY = "cd-results-scores";
const listeners = new Set<() => void>();
let fallback = "{}";

function read(): string {
  try {
    return sessionStorage.getItem(KEY) ?? fallback;
  } catch {
    return fallback;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

function parse(raw: string): TypedScores {
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(
      HOUSE_ORDER.filter((h) => typeof v[h] === "string").map((h) => [h, v[h]]),
    );
  } catch {
    return {};
  }
}

export function useTypedScores() {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  const setTyped = (next: TypedScores) => {
    fallback = JSON.stringify(next);
    try {
      sessionStorage.setItem(KEY, fallback);
    } catch {
      // Private mode: keep it for as long as the page is open.
    }
    listeners.forEach((l) => l());
  };
  return [parse(raw), setTyped] as const;
}
