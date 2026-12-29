"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  pairQuery,
  pickHouse,
  type BackdropEvent,
  type HousePair,
} from "@/lib/sport/backdrop";
import { cn } from "@/lib/cn";
import { BackdropArt } from "@/components/scoreboard/backdrop/BackdropArt";
import { HousePicker } from "@/components/scoreboard/backdrop/HousePicker";

const CORNER =
  "bg-ink/85 hover:bg-ink absolute top-3 z-10 cursor-pointer rounded-lg px-3 py-2 text-[13px] font-medium text-white transition-opacity duration-300 focus-visible:opacity-100";
const AWAKE_MS = 3000;

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
}

export function BackdropScreen({
  event,
  initialPair,
}: {
  event: BackdropEvent;
  initialPair: HousePair;
}) {
  const [pair, setPair] = useState(initialPair);
  // Corner links fade once the pointer rests, leaving only the artwork.
  const [awake, setAwake] = useState(true);

  useEffect(() => {
    let timer = window.setTimeout(() => setAwake(false), AWAKE_MS);
    const wake = () => {
      setAwake(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAwake(false), AWAKE_MS);
    };
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
    };
  }, []);

  function change(next: HousePair) {
    setPair(next);
    // Keep the pair in the address so a reload or a shared link keeps it.
    window.history.replaceState(null, "", pairQuery(next));
  }

  return (
    <main className="bd-calm relative h-dvh w-screen overflow-hidden">
      <BackdropArt event={event} pair={pair} />
      <Link
        href={`/scoreboard/backdrop${pairQuery(pair)}`}
        className={cn(CORNER, "left-3", !awake && "opacity-0")}
      >
        กีฬาทั้งหมด
      </Link>
      <button
        type="button"
        onClick={toggleFullscreen}
        className={cn(CORNER, "right-3", !awake && "opacity-0")}
      >
        เต็มจอ
      </button>
      <div className="bd-picker absolute inset-x-0 bottom-[max(1.6vh,10px)] flex justify-center">
        <HousePicker
          pair={pair}
          onPick={(side, house) => change(pickHouse(pair, side, house))}
          onSwap={() => change({ a: pair.b, b: pair.a })}
        />
      </div>
    </main>
  );
}
