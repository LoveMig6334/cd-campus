"use client";

import { memo, useEffect, useState, type CSSProperties } from "react";
import type { House, MatchView } from "@/lib/types";
import {
  DEFAULT_PAIR,
  findBackdrop,
  type BackdropId,
  type HousePair,
} from "@/lib/sport/backdrop";
import { HOUSE_HEX } from "@/lib/sport/colors";
import { isTimed, SPORTS } from "@/lib/sport/rules";
import {
  FADE,
  sceneKey,
  transitionMs,
  type Scene,
  type Transition,
  type TransitionKind,
} from "@/lib/sport/scene";
import { cn } from "@/lib/cn";
import { BackdropArt } from "@/components/scoreboard/backdrop/BackdropArt";
import { HousePlate } from "@/components/scoreboard/backdrop/HousePlate";
import {
  ResultsIntro,
  ResultsPodium,
} from "@/components/scoreboard/backdrop/ResultsScreen";
import { BasketballBoard } from "@/components/scoreboard/BasketballBoard";
import { ClosingScreen } from "@/components/scoreboard/backdrop/ClosingScreen";
import { IdleScreen, MatchScreen } from "@/components/scoreboard/screens";

type Layer = {
  id: number;
  key: string;
  scene: Scene;
  match: MatchView | null;
  /** How long the transition bringing it in takes; reveals wait for it. */
  enterMs: number;
};

type Stage = {
  front: Layer;
  /** The scene being replaced, kept until the transition has finished. */
  back: Layer | null;
  run: Transition | null;
  requestKey: string;
};

const BACK_ANIM: Record<TransitionKind, string> = {
  cut: "",
  fade: "",
  slide: "tx-slide-out",
  clash: "tx-hide-mid",
};
const FRONT_ANIM: Record<TransitionKind, string> = {
  cut: "",
  fade: "tx-fade-in",
  slide: "tx-slide-in",
  clash: "tx-show-mid",
};

/**
 * Renders the scene on air and plays the transition whenever it changes. A new
 * `requestKey` means the operator sent this scene, so their transition plays;
 * otherwise the board changed by itself (a match opened or ended).
 */
export function BoardStage({
  scene,
  match,
  now,
  transition,
  requestKey,
}: {
  scene: Scene;
  match: MatchView | null;
  now: number;
  transition: Transition;
  requestKey: string;
}) {
  // Ranks open inside the same layer, without a transition.
  const key =
    scene.kind === "match"
      ? `match:${match?.id ?? ""}`
      : scene.kind === "results"
        ? `results:${scene.step}`
        : sceneKey(scene);
  const [stage, setStage] = useState<Stage>({
    front: { id: 0, key, scene, match, enterMs: 0 },
    back: null,
    run: null,
    requestKey,
  });

  // Adjusted during render so the outgoing scene never blinks out for a frame.
  if (stage.front.key !== key) {
    const run =
      stage.requestKey !== requestKey
        ? transition
        : scene.kind === "match"
          ? null
          : FADE;
    const animated = run !== null && run.kind !== "cut";
    setStage({
      front: {
        id: stage.front.id + 1,
        key,
        scene,
        match,
        enterMs: run ? transitionMs(run) : 0,
      },
      back: animated ? stage.front : null,
      run: animated ? run : null,
      requestKey,
    });
  } else if (stage.front.match !== match || stage.requestKey !== requestKey) {
    setStage({ ...stage, front: { ...stage.front, scene, match }, requestKey });
  }

  const { front, back, run } = stage;
  const ms = run ? transitionMs(run) : 0;

  useEffect(() => {
    if (ms === 0) return;
    const t = setTimeout(
      () => setStage((s) => ({ ...s, back: null, run: null })),
      ms + 80,
    );
    return () => clearTimeout(t);
  }, [front.id, ms]);

  const layers = back ? [back, front] : [front];
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ "--tx-ms": `${ms}ms` } as CSSProperties}
    >
      {layers.map((layer) => (
        <div
          key={layer.id}
          aria-hidden={layer !== front}
          className={cn(
            "bg-cream absolute inset-0 overflow-hidden",
            run && (layer === front ? FRONT_ANIM : BACK_ANIM)[run.kind],
          )}
        >
          <SceneView layer={layer} now={now} />
        </div>
      ))}
      {run?.kind === "clash" && (
        <ClashPanels
          key={front.id}
          pair={pairOf(front) ?? (back && pairOf(back)) ?? DEFAULT_PAIR}
        />
      )}
    </div>
  );
}

function pairOf({ scene, match }: Layer): HousePair | null {
  if (scene.kind === "backdrop") return scene.pair;
  if (scene.kind === "match" && match) {
    return { a: match.houseA.key, b: match.houseB.key };
  }
  return null;
}

function SceneView({
  layer: { scene, match, enterMs },
  now,
}: {
  layer: Layer;
  now: number;
}) {
  if (scene.kind === "backdrop") {
    return (
      <BackdropScene event={scene.event} a={scene.pair.a} b={scene.pair.b} />
    );
  }
  if (scene.kind === "match" && match) {
    return isTimed(SPORTS[match.sport]) ? (
      <BasketballBoard match={match} now={now} />
    ) : (
      <MatchScreen match={match} now={now} />
    );
  }
  if (scene.kind === "results") {
    return scene.step === "intro" ? (
      <ResultsIntro />
    ) : (
      <ResultsPodium rows={scene.rows} startMs={enterMs} />
    );
  }
  if (scene.kind === "closing") return <ClosingScreen now={now} />;
  return <IdleScreen now={now} />;
}

/** Flat props + memo: the artwork must not re-render on every clock tick. */
const BackdropScene = memo(function BackdropScene({
  event: id,
  a,
  b,
}: {
  event: BackdropId;
  a: House;
  b: House;
}) {
  const event = findBackdrop(id);
  if (!event) return null;
  const pair = { a, b };
  return (
    <div className="bd-settled relative h-full">
      <BackdropArt event={event} pair={pair} />
      <div className="bd-picker absolute inset-x-0 bottom-[max(1.6vh,10px)] flex justify-center">
        <HousePlate pair={pair} />
      </div>
    </div>
  );
});

/** Both houses slam shut over the screen, then pull apart on the new scene. */
function ClashPanels({ pair }: { pair: HousePair }) {
  const seam = "57,-2 47,36 54,42 43,102";
  return (
    <div aria-hidden className="absolute inset-0">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="tx-clash-right absolute inset-0 h-full w-full"
      >
        <polygon points={`102,-2 ${seam} 102,102`} fill={HOUSE_HEX[pair.b]} />
      </svg>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="tx-clash-left absolute inset-0 h-full w-full overflow-visible"
      >
        <polygon points={`-2,-2 ${seam} -2,102`} fill={HOUSE_HEX[pair.a]} />
        {[
          ["var(--color-ink)", "5.6vw"],
          ["var(--color-yellow)", "4vw"],
        ].map(([stroke, width]) => (
          <polyline
            key={stroke}
            points={seam}
            fill="none"
            stroke={stroke}
            vectorEffect="non-scaling-stroke"
            style={{ strokeWidth: width }}
          />
        ))}
      </svg>
    </div>
  );
}
