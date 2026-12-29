import { useId } from "react";
import {
  HOUSE_DEEP,
  HOUSE_LIGHT,
  type BackdropEvent,
  type HousePair,
} from "@/lib/sport/backdrop";
import { HOUSE_HEX } from "@/lib/sport/colors";
import type { House } from "@/lib/types";
import type { Tone } from "@/components/scoreboard/backdrop/Kid";
import { SCENES } from "@/components/scoreboard/backdrop/scenes";
import { BackdropTitle } from "@/components/scoreboard/backdrop/titles";

export const toneOf = (h: House): Tone => ({
  base: HOUSE_HEX[h],
  deep: HOUSE_DEEP[h],
  light: HOUSE_LIGHT[h],
});

/** The full 16:9 artwork for one event; bleeds past the stage on purpose. */
export function BackdropArt({
  event,
  pair,
}: {
  event: BackdropEvent;
  pair: HousePair;
}) {
  const uid = useId();
  const Scene = SCENES[event.id];
  return (
    <svg
      viewBox="0 0 1920 1080"
      className="font-poster block h-full w-full overflow-visible"
      role="img"
      aria-label={`${event.th}${event.division ? ` ${event.division}` : ""} · ${event.en}`}
    >
      <g key={`${pair.a}-${pair.b}`}>
        <Scene a={toneOf(pair.a)} b={toneOf(pair.b)} uid={uid} />
      </g>
      <BackdropTitle event={event} />
    </svg>
  );
}
