"use client";

import { useEffect, useState } from "react";
import type { MatchView } from "@/lib/types";
import { parsePreviewShow, PREVIEW_READY } from "@/lib/sport/previewMessage";
import {
  isMatchOpen,
  sceneKey,
  type Scene,
  type Transition,
} from "@/lib/sport/scene";
import { BoardStage } from "@/components/scoreboard/BoardStage";

const CUT = { kind: "cut", ms: 400 } as const;
/** Long enough to register the scene on air before it is replaced. */
const REHEARSE_HOLD_MS = 500;

export function BoardPreview({
  match,
  serverNow,
}: {
  match: MatchView | null;
  serverNow: number;
}) {
  const [now, setNow] = useState(serverNow);
  const [board, setBoard] = useState<{
    scene: Scene;
    transition: Transition;
  }>({
    scene: { kind: "idle" },
    transition: CUT,
  });

  useEffect(() => {
    const offset = serverNow - Date.now();
    const t = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(t);
  }, [serverNow]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const msg = parsePreviewShow(e.data);
      if (!msg) return;
      clearTimeout(timer);
      const { scene, rehearse } = msg;
      if (!rehearse) return setBoard({ scene, transition: CUT });
      setBoard({ scene: rehearse.from, transition: CUT });
      timer = setTimeout(
        () => setBoard({ scene, transition: rehearse.transition }),
        REHEARSE_HOLD_MS,
      );
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage(PREVIEW_READY, window.location.origin);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  const { scene } = board;
  return (
    <main className="text-ink relative h-screen w-screen overflow-hidden">
      <BoardStage
        scene={
          scene.kind === "match" && !isMatchOpen(match)
            ? { kind: "idle" }
            : scene
        }
        match={match}
        now={now}
        transition={board.transition}
        requestKey={sceneKey(scene)}
      />
    </main>
  );
}
