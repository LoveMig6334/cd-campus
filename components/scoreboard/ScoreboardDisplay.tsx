"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { MatchStatus, MatchView } from "@/lib/types";
import {
  clockOfMatch,
  formatOfMatch,
  headlineScore,
  isTimed,
  periodRemainingSeconds,
  shotClockRemaining,
  SPORTS,
  stateOfMatch,
} from "@/lib/sport/rules";
import { sceneKey, type BoardConfig, type Scene } from "@/lib/sport/scene";
import { contrastText, HOUSE_HEX } from "@/lib/sport/colors";
import {
  isBoardSoundId,
  soundsForTransition,
  type BoardSoundState,
} from "@/lib/sport/boardSounds";
import { cn } from "@/lib/cn";
import { BoardStage } from "@/components/scoreboard/BoardStage";
import { useBoardSounds } from "@/components/scoreboard/useBoardSounds";

const FINISHED_HOLD_MS = 30_000;

const NO_SOUND_STATE: BoardSoundState = {
  matchId: null,
  period: 0,
  finished: false,
  periodOver: false,
  shotClock: null,
};

/** What the sound rules see this tick; only timed sports make any noise. */
function boardSoundState(
  match: MatchView | null,
  now: number,
): BoardSoundState {
  if (match === null) return NO_SOUND_STATE;
  const config = SPORTS[match.sport];
  if (!isTimed(config)) return NO_SOUND_STATE;
  const format = formatOfMatch(match);
  const inPlay = match.status === "live" || match.status === "paused";
  return {
    matchId: match.id,
    period: match.currentSet,
    finished: match.status === "finished",
    periodOver:
      inPlay &&
      periodRemainingSeconds(config, format, clockOfMatch(match), now) === 0,
    shotClock: inPlay ? shotClockRemaining(match, now) : null,
  };
}

/**
 * Hall display board (1920×1080, viewed from ~20 m). Read-only: the server is
 * the only source of truth — realtime events just trigger a re-read, and the
 * last known score stays on screen while the connection is down.
 */
export function ScoreboardDisplay({
  match,
  board,
  serverNow,
  monitor = false,
}: {
  match: MatchView | null;
  /** The scene on air and the transition that brings it in. */
  board: BoardConfig;
  serverNow: number;
  /** Shown inside the console's "On air" frame: stay silent. */
  monitor?: boolean;
}) {
  const router = useRouter();
  const [connected, setConnected] = useState(true);
  const [now, setNow] = useState(serverNow);
  const { play, unlocked } = useBoardSounds(!monitor);
  // Server-clock offset so the elapsed timer and the 30s finished-hold don't
  // trust the kiosk machine's clock. Set in the effect below before the first
  // tick; until then `now` is the server's own render timestamp.
  const offsetRef = useRef(0);

  useEffect(() => {
    offsetRef.current = serverNow - Date.now();
  }, [serverNow]);

  // Faster ticks while a shot clock runs so its last seconds read true.
  const shotClockRunning =
    match?.shotClockEndsAt !== null && match?.shotClockEndsAt !== undefined;
  useEffect(() => {
    const t = setInterval(
      () => setNow(Date.now() + offsetRef.current),
      shotClockRunning ? 500 : 1000,
    );
    return () => clearInterval(t);
  }, [shotClockRunning]);

  // Same lazy-client pattern as components/RealtimeRefresh.tsx, but with a
  // 300ms debounce (score taps should land in ~1s) and connection-status UI.
  useEffect(() => {
    let cancelled = false;
    let teardown: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;

    void (async () => {
      const { createClient } = await import("@/lib/supabase/client");
      if (cancelled) return;
      const supabase = createClient();
      const channel = supabase.channel("rt-scoreboard");
      const schedule = () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), 300);
      };
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        schedule,
      );
      // Roster edits (add / remove / on-court toggle) touch only this table.
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_players" },
        schedule,
      );
      // A scene sent from /console/display (site_config.scoreboard_display).
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_config" },
        schedule,
      );
      // Operator-triggered sounds from the console's Sound panel.
      channel.on("broadcast", { event: "sound" }, ({ payload }) => {
        const id: unknown = payload?.id;
        if (isBoardSoundId(id)) play(id);
      });
      let everConnected = false;
      channel.subscribe((status) => {
        const ok = status === "SUBSCRIBED";
        setConnected(ok);
        // Catch up on anything missed during a drop.
        if (ok && everConnected) router.refresh();
        if (ok) everConnected = true;
      });
      teardown = () => void supabase.removeChannel(channel);
    })();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      teardown?.();
    };
  }, [router, play]);

  // Buzzer at 0:00 / End period, horn when the shot clock expires — played
  // here so the sound comes out of the hall speakers, not the operator's
  // device. Transition-based, so a reload of an expired period stays quiet.
  // Runs after every render (each clock tick) and diffs against the last
  // sample, so no dependency list is needed.
  const soundState = boardSoundState(match, now);
  const prevSoundState = useRef(soundState);
  useEffect(() => {
    for (const id of soundsForTransition(prevSoundState.current, soundState)) {
      play(id);
    }
    prevSoundState.current = soundState;
  });

  // FINISHED holds for 30s measured from endedAt (refresh-safe), then IDLE —
  // derived from the ticking clock, so no timer state to manage.
  const holdUntil =
    match?.status === "finished" && match.endedAt
      ? Date.parse(match.endedAt) + FINISHED_HOLD_MS
      : null;

  const matchUp =
    match !== null &&
    match.status !== "cancelled" &&
    !(holdUntil !== null && now >= holdUntil);
  // With no match to follow, the match scene rests on the holding screen.
  const scene: Scene =
    board.scene.kind === "match" && !matchUp ? { kind: "idle" } : board.scene;
  const onMatch = scene.kind === "match";

  // Transitions play short overlay splashes: a match that opens while the
  // board is already following matches gets VS (a scene sent by the operator
  // brings its own transition); status changes on the same match show
  // START / PAUSE / RESUME / WINNER stamps. State is adjusted during render
  // (React's "adjust state when props change" pattern) and expires off the
  // ticking clock — no timers, refresh-safe.
  const requestKey = sceneKey(board.scene);
  const [prevScene, setPrevScene] = useState({ onMatch, requestKey });
  const [introUntil, setIntroUntil] = useState<number | null>(null);
  if (prevScene.onMatch !== onMatch || prevScene.requestKey !== requestKey) {
    setPrevScene({ onMatch, requestKey });
    const opened = !prevScene.onMatch && onMatch;
    if (opened && prevScene.requestKey === requestKey) {
      setIntroUntil(now + 2600);
    }
  }
  const intro =
    match !== null && introUntil !== null && now < introUntil && onMatch;

  type SplashKind = "start" | "pause" | "resume" | "winner";
  const [prevMatch, setPrevMatch] = useState<{
    id: string;
    status: MatchStatus;
  } | null>(match ? { id: match.id, status: match.status } : null);
  const [splash, setSplash] = useState<{
    kind: SplashKind;
    until: number;
  } | null>(null);
  if (match?.id !== prevMatch?.id || match?.status !== prevMatch?.status) {
    const from =
      prevMatch && match && prevMatch.id === match.id ? prevMatch.status : null;
    setPrevMatch(match ? { id: match.id, status: match.status } : null);
    if (match && from) {
      if (from === "scheduled" && match.status === "live") {
        setSplash({ kind: "start", until: now + 2400 });
      } else if (from === "live" && match.status === "paused") {
        setSplash({ kind: "pause", until: now + 2200 });
      } else if (from === "paused" && match.status === "live") {
        setSplash({ kind: "resume", until: now + 2200 });
      } else if (match.status === "finished") {
        setSplash({ kind: "winner", until: now + 5000 });
      }
    }
  }
  const activeSplash =
    onMatch && splash !== null && now < splash.until ? splash : null;

  return (
    <main className="bg-cream text-ink relative h-screen w-screen overflow-hidden">
      <BoardStage
        scene={scene}
        match={match}
        now={now}
        transition={board.transition}
        requestKey={requestKey}
      />

      {intro && match && <VsSplash match={match} />}
      {!intro && activeSplash && match && (
        <StatusSplash kind={activeSplash.kind} match={match} />
      )}

      <div
        className={cn(
          "border-line bg-paper absolute right-4 bottom-4 z-30 flex items-center gap-2 border-[1.5px] px-3 py-1.5 font-mono text-[12px] tracking-[0.16em] uppercase transition-opacity",
          connected ? "pointer-events-none opacity-0" : "opacity-100",
        )}
        role="status"
      >
        <span className="bg-house-pink inline-block size-2 animate-pulse rounded-full" />
        Reconnecting · กำลังเชื่อมต่อ
      </div>

      {/* Browser autoplay policy: any tap or key on the page unlocks audio. */}
      {!monitor && !unlocked && (
        <div
          className="border-line bg-yellow text-ink absolute bottom-4 left-4 z-30 flex items-center gap-2 border-[1.5px] px-3 py-1.5 font-mono text-[12px] tracking-[0.16em] uppercase"
          role="status"
        >
          🔇 Tap to enable sound · แตะเพื่อเปิดเสียง
        </div>
      )}
    </main>
  );
}

/** Short full-screen splash when the board flips from idle to a match. */
function VsSplash({ match }: { match: MatchView }) {
  const sides = [
    {
      info: match.houseA,
      anim: "animate-[sb-slam-left_0.55s_ease-out_both]",
    },
    {
      info: match.houseB,
      anim: "animate-[sb-slam-right_0.55s_ease-out_both]",
    },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 z-20 animate-[sb-splash-out_2.6s_ease-in_both]">
      <div className="grid h-full grid-cols-2">
        {sides.map(({ info, anim }) => {
          const bg = HOUSE_HEX[info.key];
          return (
            <div
              key={info.key}
              className={cn("flex items-center justify-center", anim)}
              style={{ background: bg, color: contrastText(bg) }}
            >
              <span className="px-[2vw] text-center font-mono text-[5vh] tracking-[0.24em] uppercase">
                {info.nameEn}
                <br />
                {info.nameTh}
              </span>
            </div>
          );
        })}
      </div>
      <div className="absolute inset-0 grid place-items-center">
        <span className="border-line bg-paper text-ink font-display animate-[sb-pop_0.5s_ease-out_0.45s_both] border-[3px] px-[3vw] py-[1vh] text-[16vh] leading-none italic [box-shadow:10px_10px_0_var(--color-ink)]">
          VS
        </span>
      </div>
    </div>
  );
}

/** Transient full-screen stamp for match lifecycle moments. */
function StatusSplash({
  kind,
  match,
}: {
  kind: "start" | "pause" | "resume" | "winner";
  match: MatchView;
}) {
  if (kind === "winner") {
    const winner = match.winner === "b" ? match.houseB : match.houseA;
    const bg = HOUSE_HEX[winner.key];
    const fg = contrastText(bg);
    const config = SPORTS[match.sport];
    const won = headlineScore(config, stateOfMatch(match), true);
    const timed = isTimed(config);
    return (
      <div className="bg-ink/50 pointer-events-none absolute inset-0 z-20 grid animate-[sb-splash-out_5s_ease-in_both] place-items-center">
        <div
          className="border-line flex animate-[sb-pop_0.6s_ease-out_both] flex-col items-center gap-[1.6vh] border-[3px] px-[5vw] py-[4vh] text-center [box-shadow:12px_12px_0_var(--color-ink)]"
          style={{ background: bg, color: fg }}
        >
          <div className="font-mono text-[2.4vh] tracking-[0.34em] uppercase">
            ★ Winner ★
          </div>
          <div className="font-display text-[12vh] leading-none italic">
            {winner.nameEn} · {winner.nameTh}
          </div>
          <div className="font-display text-[6vh] leading-none italic">
            ชนะ!
          </div>
          <div className="font-mono text-[2.6vh] tracking-[0.2em] tabular-nums">
            {won.a}–{won.b}
            {timed ? "" : " SETS"} ·{" "}
            {match.sets.map((s) => `${s.a}:${s.b}`).join("  ")}
          </div>
        </div>
      </div>
    );
  }

  const CARD: Record<
    "start" | "pause" | "resume",
    { className: string; titleTh: string; titleEn: string; totalS: string }
  > = {
    start: {
      className: "bg-yellow text-ink",
      titleTh: "เริ่มการแข่งขัน!",
      titleEn: "★ Match start ★",
      totalS: "2.4s",
    },
    pause: {
      className: "bg-paper text-ink",
      titleTh: "พักการแข่งขัน",
      titleEn: "‖ Paused",
      totalS: "2.2s",
    },
    resume: {
      className: "bg-blue text-white",
      titleTh: "เล่นต่อ!",
      titleEn: "▶ Resume",
      totalS: "2.2s",
    },
  };
  const card = CARD[kind];
  return (
    <div
      className="bg-ink/30 pointer-events-none absolute inset-0 z-20 grid place-items-center"
      style={{ animation: `sb-splash-out ${card.totalS} ease-in both` }}
    >
      <div
        className={cn(
          "border-line flex animate-[sb-pop_0.5s_ease-out_both] flex-col items-center gap-[1.2vh] border-[3px] px-[5vw] py-[3vh] [box-shadow:10px_10px_0_var(--color-ink)]",
          card.className,
        )}
      >
        <div className="font-display text-[9vh] leading-none italic">
          {card.titleTh}
        </div>
        <div className="font-mono text-[2.4vh] tracking-[0.3em] uppercase">
          {card.titleEn}
        </div>
      </div>
    </div>
  );
}
