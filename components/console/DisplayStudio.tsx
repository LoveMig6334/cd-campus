"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { sendToBoard } from "@/app/console/display/actions";
import type { House, MatchView } from "@/lib/types";
import {
  BACKDROP_EVENTS,
  DEFAULT_PAIR,
  findBackdrop,
  HOUSE_ORDER,
  HOUSE_TH,
  pickHouse,
  type BackdropId,
  type HousePair,
  type Side,
} from "@/lib/sport/backdrop";
import { HOUSE_HEX } from "@/lib/sport/colors";
import {
  PREVIEW_READY,
  PREVIEW_SHOW,
  type PreviewShow,
} from "@/lib/sport/previewMessage";
import {
  readScore,
  standings,
  type HouseScores,
  type Standing,
} from "@/lib/sport/results";
import { SPORTS } from "@/lib/sport/rules";
import {
  FADE,
  isMatchOpen,
  isRest,
  sceneKey,
  type BoardConfig,
  type RestScene,
  type ResultsScene,
  type Scene,
  type Transition,
} from "@/lib/sport/scene";
import { cn } from "@/lib/cn";
import { BoardMonitor } from "@/components/console/BoardMonitor";
import { useTypedScores } from "@/components/console/useTypedScores";
import { Badge, Button, HouseDot, Panel } from "@/components/console/ui";
import { ClosingArt } from "@/components/scoreboard/backdrop/ClosingScreen";
import { ResultsIntro } from "@/components/scoreboard/backdrop/ResultsScreen";
import { BackdropArt } from "@/components/scoreboard/backdrop/BackdropArt";

type Choice = Exclude<Scene["kind"], "backdrop"> | BackdropId;

const TRANSITIONS: { kind: Transition["kind"]; en: string; th: string }[] = [
  { kind: "cut", en: "Cut", th: "ตัดทันที" },
  { kind: "fade", en: "Fade", th: "ค่อยๆ เปลี่ยน" },
  { kind: "slide", en: "Slide", th: "เลื่อนเข้า" },
  { kind: "clash", en: "Clash", th: "สองสีชนกัน" },
];
const SPEEDS: { ms: Transition["ms"]; th: string }[] = [
  { ms: 400, th: "เร็ว" },
  { ms: 800, th: "ปกติ" },
  { ms: 1400, th: "ช้า" },
];
const STATUS_TH: Partial<Record<MatchView["status"], string>> = {
  scheduled: "รอเริ่ม",
  live: "กำลังแข่ง",
  paused: "พักการแข่งขัน",
};

const REST_TH: Record<RestScene["kind"], string> = {
  idle: "Idle ปกติ",
  closing: "Idle ปิดกีฬาสี",
};

const STEP_TH: Record<ResultsScene["step"], string> = {
  intro: "หน้าเปิด",
  podium: "อันดับ 1–4",
};

const textScores = (scores: HouseScores) =>
  Object.fromEntries(HOUSE_ORDER.map((h) => [h, String(scores[h])])) as Record<
    House,
    string
  >;

function readScores(text: Record<House, string>): HouseScores | null {
  const entries = HOUSE_ORDER.map((h) => [h, readScore(text[h])] as const);
  return entries.some(([, n]) => n === null)
    ? null
    : (Object.fromEntries(entries) as HouseScores);
}

const choiceOf = (scene: Scene): Choice =>
  scene.kind === "backdrop" ? scene.event : scene.kind;

const eventName = (id: BackdropId) => {
  const e = findBackdrop(id)!;
  return e.division ? `${e.th} ${e.division}` : e.th;
};

function sceneName(scene: Scene): string {
  if (isRest(scene)) return REST_TH[scene.kind];
  if (scene.kind === "match") return "กีฬาทั่วไป";
  if (scene.kind === "results") {
    return scene.step === "intro"
      ? `คะแนนรวม · ${STEP_TH.intro}`
      : `คะแนนรวม · เปิดแล้ว ${scene.rows.length}/4 สี`;
  }
  const { a, b } = scene.pair;
  return `${eventName(scene.event)} · ${HOUSE_TH[a]} พบ ${HOUSE_TH[b]}`;
}

export function DisplayStudio({
  board,
  match,
  opening,
  official,
}: {
  board: BoardConfig;
  match: MatchView | null;
  /** Scene loaded in Preview when the page opens. */
  opening: Scene;
  /** Total scores recorded in the system. */
  official: HouseScores;
}) {
  const [choice, setChoice] = useState<Choice>(choiceOf(opening));
  // Each sport remembers its own pair while the page is open.
  const [pairs, setPairs] = useState<Partial<Record<BackdropId, HousePair>>>(
    opening.kind === "backdrop" ? { [opening.event]: opening.pair } : {},
  );
  const [step, setStep] = useState<ResultsScene["step"]>(
    opening.kind === "results" ? opening.step : "intro",
  );
  const [revealFrom, setRevealFrom] = useState<1 | 4>(
    opening.kind === "results" && opening.step === "podium" ? opening.from : 1,
  );
  const [typed, setTyped] = useTypedScores();
  const [transition, setTransition] = useState<Transition>(board.transition);
  const [error, setError] = useState<string | null>(null);
  const [pending, startSending] = useTransition();
  const [previewReady, setPreviewReady] = useState(false);
  const previewRef = useRef<HTMLIFrameElement>(null);

  const pairFor = (id: BackdropId) => pairs[id] ?? DEFAULT_PAIR;
  // Results: columns already open on the board, and the one a press opens next.
  const liveRows =
    board.scene.kind === "results" && board.scene.step === "podium"
      ? board.scene.rows
      : null;
  const scoreText = {
    ...textScores(official),
    ...Object.fromEntries(
      (liveRows ?? []).map((row) => [row.house, String(row.score)]),
    ),
    ...typed,
  };
  const scores = readScores(scoreText);
  const table = scores ? standings(scores) : null;
  const badScores = choice === "results" && step === "podium" && !table;
  const isOpen = (slot: number) =>
    liveRows?.some((row) => row.slot === slot) ?? false;
  const next = liveRows
    ? (revealFrom === 1 ? table : table && [...table].reverse())?.find(
        (row) => !isOpen(row.slot),
      )
    : undefined;
  const podiumWith = (rows: Standing[]): ResultsScene => ({
    kind: "results",
    step: "podium",
    rows,
    from: revealFrom,
  });
  const results: ResultsScene =
    step === "podium" && table
      ? podiumWith(
          liveRows
            ? table.filter((row) => isOpen(row.slot) || row === next)
            : [],
        )
      : { kind: "results", step: "intro" };
  const revealing = choice === "results" && step === "podium" && !!liveRows;
  const draft: Scene =
    choice === "results"
      ? results
      : choice === "idle" || choice === "closing" || choice === "match"
        ? { kind: choice }
        : { kind: "backdrop", event: choice, pair: pairFor(choice) };
  const draftKey = sceneKey(draft);
  const onAirKey = sceneKey(board.scene);
  const matchOpen = isMatchOpen(match);
  /** What the board would really draw: a match scene without a match rests. */
  const drawn = (scene: Scene) =>
    scene.kind === "match" && !matchOpen ? board.rest : scene;
  const drawnKey = sceneKey(drawn(draft));
  const onAir = draftKey === onAirKey && !badScores;
  const blocked = (draft.kind === "match" && !matchOpen) || badScores;

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data === PREVIEW_READY) {
        setPreviewReady(true);
      }
    };
    window.addEventListener("message", onMessage);
    // The frame may have announced itself before this page hydrated.
    const t = setTimeout(() => setPreviewReady(true), 2500);
    return () => {
      clearTimeout(t);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  function show(
    rehearse?: PreviewShow["rehearse"],
    scene: Scene = drawn(draft),
  ) {
    const msg: PreviewShow = { type: PREVIEW_SHOW, scene, rehearse };
    previewRef.current?.contentWindow?.postMessage(msg, window.location.origin);
  }
  const showRef = useRef(show);
  useEffect(() => {
    showRef.current = show;
  });
  useEffect(() => {
    if (previewReady) showRef.current();
  }, [previewReady, drawnKey]);

  function send(scene: Scene, how: Transition) {
    setError(null);
    startSending(async () => {
      try {
        const result = await sendToBoard(scene, how);
        if (!result.ok) return setError(result.error);
        // With the title on air, line up the reveal as the next cue.
        if (scene.kind === "results") setStep("podium");
      } catch {
        setError("ส่งไม่สำเร็จ ลองอีกครั้ง หรือล็อกอินใหม่");
      }
    });
  }

  const programLabel =
    board.scene.kind === "match" && !matchOpen
      ? `กีฬาทั่วไป (ไม่มีแมตช์ แสดง ${REST_TH[board.rest.kind]})`
      : sceneName(board.scene);

  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_212px_minmax(0,1fr)]">
        <BoardMonitor
          src="/scoreboard/preview"
          title="Preview"
          label={sceneName(draft)}
          frameRef={previewRef}
        />

        <section aria-label="Transition" className="grid gap-3 lg:pt-8">
          <div className="grid grid-cols-2 gap-2">
            {TRANSITIONS.map((t) => (
              <Toggle
                key={t.kind}
                on={transition.kind === t.kind}
                onClick={() => setTransition({ ...transition, kind: t.kind })}
                className="px-2 py-2 text-left"
              >
                <span className="block text-[14px] font-semibold">{t.en}</span>
                <span className="block text-[12px] opacity-75">{t.th}</span>
              </Toggle>
            ))}
          </div>
          <div
            role="group"
            aria-label="ความเร็ว"
            className="grid grid-cols-3 gap-2"
          >
            {SPEEDS.map((s) => (
              <Toggle
                key={s.ms}
                on={transition.ms === s.ms && transition.kind !== "cut"}
                disabled={transition.kind === "cut"}
                onClick={() => setTransition({ ...transition, ms: s.ms })}
                className="py-1.5 text-[13px]"
              >
                {s.th}
              </Toggle>
            ))}
          </div>
          <Button
            variant="ghost"
            disabled={onAir || blocked}
            onClick={() => show({ from: drawn(board.scene), transition })}
          >
            ลองดูใน Preview
          </Button>
          <Button
            className="flex-col gap-0 py-3.5"
            disabled={onAir || blocked || pending}
            onClick={() => send(draft, transition)}
          >
            <span className="text-[17px] font-semibold">
              {pending
                ? "กำลังส่ง…"
                : onAir
                  ? revealing
                    ? "เปิดครบแล้ว"
                    : "อยู่บนจอแล้ว"
                  : revealing
                    ? next
                      ? `เปิดอันดับ ${next.rank}`
                      : "แก้คะแนนบนจอ"
                    : "ยืนยัน ส่งขึ้นจอ"}
            </span>
            {revealing && next && !pending && (
              <span className="text-[13px] opacity-80">
                สี{HOUSE_TH[next.house]} {next.score.toLocaleString("en-US")}{" "}
                คะแนน
              </span>
            )}
          </Button>
          <p role="status" className="text-[13px] text-red-600 empty:hidden">
            {error}
          </p>
        </section>

        <BoardMonitor
          src="/scoreboard?monitor=1"
          title="On air"
          label={programLabel}
          live
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Scenes · ฉากทั้งหมด">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            <SceneCard
              name={REST_TH.idle}
              note="การแข่งขันกีฬาสี"
              selected={choice === "idle"}
              live={onAirKey === "idle"}
              onSelect={() => setChoice("idle")}
            >
              <IdleThumb />
            </SceneCard>
            <SceneCard
              name={REST_TH.closing}
              note="การแข่งขันปิดกีฬาสี"
              selected={choice === "closing"}
              live={onAirKey === "closing"}
              onSelect={() => setChoice("closing")}
            >
              <span className="bd-still block h-full">
                <ClosingArt />
              </span>
            </SceneCard>
            <SceneCard
              name="กีฬาทั่วไป"
              note={
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      matchOpen
                        ? "animate-pulse bg-emerald-500"
                        : "bg-gray-300",
                    )}
                  />
                  {matchOpen
                    ? `Active · ${STATUS_TH[match.status]}`
                    : "Inactive"}
                </span>
              }
              selected={choice === "match"}
              live={onAirKey === "match"}
              dim={!matchOpen}
              onSelect={() => setChoice("match")}
            >
              <MatchThumb match={matchOpen ? match : null} />
            </SceneCard>
            <SceneCard
              name="ประกาศคะแนนรวม"
              note="Final standings"
              selected={choice === "results"}
              live={board.scene.kind === "results"}
              onSelect={() => setChoice("results")}
            >
              <span className="bd-still block h-full">
                <ResultsIntro />
              </span>
            </SceneCard>
            {BACKDROP_EVENTS.map((e) => (
              <SceneCard
                key={e.id}
                name={eventName(e.id)}
                note={e.en}
                selected={choice === e.id}
                live={
                  board.scene.kind === "backdrop" && board.scene.event === e.id
                }
                onSelect={() => setChoice(e.id)}
              >
                <span className="bd-still block h-full">
                  <BackdropArt event={e} pair={pairFor(e.id)} />
                </span>
              </SceneCard>
            ))}
          </div>
        </Panel>

        <Panel title={`Settings · ตั้งค่า ${sceneTitle(draft)}`}>
          {draft.kind === "backdrop" ? (
            <PairSettings
              pair={draft.pair}
              onChange={(pair) => setPairs({ ...pairs, [draft.event]: pair })}
            />
          ) : draft.kind === "results" ? (
            <ResultsSettings
              step={step}
              onStep={setStep}
              text={scoreText}
              onText={(house, value) => setTyped({ ...typed, [house]: value })}
              edited={HOUSE_ORDER.some(
                (h) => scoreText[h] !== String(official[h]),
              )}
              onReset={() => setTyped(liveRows ? textScores(official) : {})}
              table={table}
              from={revealFrom}
              onFrom={setRevealFrom}
              isOpen={liveRows && isOpen}
              pending={pending}
              onToggle={(slot) =>
                table &&
                send(
                  podiumWith(
                    table.filter((row) =>
                      row.slot === slot ? !isOpen(slot) : isOpen(row.slot),
                    ),
                  ),
                  transition,
                )
              }
              onPreviewAll={() => table && show(undefined, podiumWith(table))}
            />
          ) : draft.kind === "match" ? (
            <MatchSettings
              match={matchOpen ? match : null}
              board={board}
              pending={pending}
              onFade={(scene) =>
                send(scene, {
                  ...FADE,
                  ms: transition.kind === "cut" ? FADE.ms : transition.ms,
                })
              }
            />
          ) : (
            <p className="text-[14px] text-gray-600">
              หน้าพักจอ มีชื่องาน สีทั้ง 4 และนาฬิกา ฉากนี้ไม่มีค่าให้ปรับ
              ส่งขึ้นจอได้เลย เมื่อแมตช์จบ จอจะกลับมาที่หน้า Idle ที่ส่งล่าสุด
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}

const sceneTitle = (scene: Scene) =>
  scene.kind === "backdrop"
    ? eventName(scene.event)
    : scene.kind === "match"
      ? "กีฬาทั่วไป"
      : scene.kind === "results"
        ? "คะแนนรวม"
        : REST_TH[scene.kind];

function Toggle({
  on,
  className,
  children,
  ...rest
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        "cursor-pointer rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        on
          ? "border-sky bg-sky-soft text-marine"
          : "hover:border-sky border-gray-200 bg-white text-gray-700",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

function SceneCard({
  name,
  note,
  selected,
  live,
  dim = false,
  onSelect,
  children,
}: {
  name: string;
  note: ReactNode;
  /** Loaded in Preview. */
  selected: boolean;
  live: boolean;
  dim?: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "min-w-0 cursor-pointer rounded-xl border p-2 text-left transition-colors",
        selected
          ? "border-sky ring-sky/25 bg-sky-soft ring-2"
          : "hover:border-sky border-gray-200",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "relative block aspect-video overflow-hidden rounded-lg",
          dim && "opacity-45 grayscale",
        )}
      >
        {children}
      </span>
      <span className="mt-2 flex items-center justify-between gap-2 px-1">
        <span className="text-marine truncate text-[14px] font-semibold">
          {name}
        </span>
        {live && (
          <Badge tone="gold" className="shrink-0 px-2 py-0.5">
            On air
          </Badge>
        )}
      </span>
      <span className="block truncate px-1 text-[12.5px] text-gray-500">
        {note}
      </span>
    </button>
  );
}

function IdleThumb() {
  return (
    <span className="bg-cream text-ink flex h-full flex-col items-center justify-center gap-2">
      <span className="font-display text-[17px] font-semibold italic">
        การแข่งขันกีฬาสี
      </span>
      <span className="flex gap-1.5">
        {HOUSE_ORDER.map((h) => (
          <HouseDot key={h} hex={HOUSE_HEX[h]} />
        ))}
      </span>
    </span>
  );
}

function MatchThumb({ match }: { match: MatchView | null }) {
  const set = match?.sets[match.currentSet - 1];
  const half = (side: Side) => (
    <span
      className="text-ink grid h-full place-items-center text-[26px] font-semibold tabular-nums"
      style={{
        background: match
          ? HOUSE_HEX[side === "a" ? match.houseA.key : match.houseB.key]
          : "#d1d5db",
      }}
    >
      {match && match.status !== "scheduled" && set ? set[side] : "–"}
    </span>
  );
  return (
    <span className="grid h-full grid-cols-2 gap-px">
      {half("a")}
      {half("b")}
    </span>
  );
}

function PairSettings({
  pair,
  onChange,
}: {
  pair: HousePair;
  onChange: (pair: HousePair) => void;
}) {
  const row = (side: Side, label: string) => (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-gray-700">
        {label}
      </legend>
      <div className="grid grid-cols-4 gap-2">
        {HOUSE_ORDER.map((h) => {
          const on = pair[side] === h;
          return (
            <button
              key={h}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(pickHouse(pair, side, h))}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 py-2.5 text-[13px] transition-colors",
                on
                  ? "border-marine text-marine font-semibold"
                  : "hover:border-sky border-gray-200 text-gray-600",
              )}
            >
              <HouseDot hex={HOUSE_HEX[h]} className="size-6" />
              {HOUSE_TH[h]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
  return (
    <div className="grid gap-4">
      {row("a", "ฝั่งซ้าย")}
      {row("b", "ฝั่งขวา")}
      <Button
        variant="ghost"
        onClick={() => onChange({ a: pair.b, b: pair.a })}
      >
        สลับฝั่งซ้ายขวา
      </Button>
      <p className="text-[13px] text-gray-500">
        บนจอจริงจะเห็นแค่ 2 สีที่เลือก
      </p>
    </div>
  );
}

function ResultsSettings({
  step,
  onStep,
  text,
  onText,
  edited,
  onReset,
  table,
  from,
  onFrom,
  isOpen,
  pending,
  onToggle,
  onPreviewAll,
}: {
  step: ResultsScene["step"];
  onStep: (step: ResultsScene["step"]) => void;
  text: Record<House, string>;
  onText: (house: House, value: string) => void;
  /** Some score differs from the recorded one. */
  edited: boolean;
  onReset: () => void;
  /** Null while a field isn't a whole number. */
  table: Standing[] | null;
  from: 1 | 4;
  onFrom: (from: 1 | 4) => void;
  /** Null until the columns are on air. */
  isOpen: ((slot: number) => boolean) | null;
  pending: boolean;
  onToggle: (slot: number) => void;
  onPreviewAll: () => void;
}) {
  const tied = table !== null && new Set(table.map((s) => s.rank)).size < 4;
  return (
    <div className="grid gap-4">
      <div role="group" aria-label="จังหวะ" className="grid grid-cols-2 gap-2">
        {(["intro", "podium"] as const).map((s, i) => (
          <Toggle
            key={s}
            on={step === s}
            onClick={() => onStep(s)}
            className="px-3 py-2.5 text-left text-[14px] font-semibold"
          >
            {i + 1}. {STEP_TH[s]}
          </Toggle>
        ))}
      </div>
      {isOpen && table && (
        <div role="group" aria-label="เปิดทีละอันดับ" className="grid gap-2">
          <span className="text-[13px] font-medium text-gray-700">
            เปิดทีละอันดับ (ขึ้นจอทันที)
          </span>
          {table.map((row) => {
            const open = isOpen(row.slot);
            return (
              <div
                key={row.house}
                className="flex items-center gap-2 text-[14px]"
              >
                <HouseDot hex={HOUSE_HEX[row.house]} />
                <span className={cn(!open && "text-gray-500")}>
                  อันดับ {row.rank} · {HOUSE_TH[row.house]}
                </span>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => onToggle(row.slot)}
                  className={cn(
                    "ml-auto w-16 cursor-pointer rounded-lg border py-1.5 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    open
                      ? "border-gray-200 text-gray-600 hover:border-red-400 hover:text-red-600"
                      : "border-sky text-sky hover:bg-sky-soft",
                  )}
                >
                  {open ? "ซ่อน" : "เปิด"}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[13px] font-medium text-gray-700">
          คะแนนรวม
        </legend>
        {HOUSE_ORDER.map((h) => {
          const rank = table?.find((s) => s.house === h)?.rank;
          return (
            <label key={h} className="flex items-center gap-3 text-[14px]">
              <HouseDot hex={HOUSE_HEX[h]} className="size-5" />
              <span className="w-14">{HOUSE_TH[h]}</span>
              <input
                inputMode="numeric"
                value={text[h]}
                onChange={(e) => onText(h, e.target.value)}
                aria-invalid={readScore(text[h]) === null}
                className="focus:border-sky w-24 rounded-lg border border-gray-300 px-3 py-1.5 text-right text-[16px] tabular-nums outline-none aria-invalid:border-red-500"
              />
              <span className="ml-auto text-gray-500">
                {rank ? `อันดับ ${rank}` : "–"}
              </span>
            </label>
          );
        })}
      </fieldset>
      {!table && (
        <p role="alert" className="text-[13px] text-red-600">
          ใส่คะแนนเป็นจำนวนเต็มให้ครบทั้ง 4 สี
        </p>
      )}
      {tied && (
        <p className="text-[13px] text-amber-700">
          มีสีที่คะแนนเท่ากัน จะได้อันดับและเหรียญร่วมกัน
        </p>
      )}
      {edited && (
        <div className="grid gap-2">
          <p className="text-[13px] text-amber-700">
            คะแนนชุดนี้แก้เอง ไม่ตรงกับในระบบ
          </p>
          <Button variant="ghost" onClick={onReset}>
            ใช้คะแนนจากระบบ
          </Button>
        </div>
      )}
      <div role="group" aria-label="ลำดับการเปิด" className="grid gap-2">
        <span className="text-[13px] font-medium text-gray-700">
          ลำดับการเปิด
        </span>
        <div className="grid grid-cols-2 gap-2">
          {([1, 4] as const).map((f) => (
            <Toggle
              key={f}
              on={from === f}
              onClick={() => onFrom(f)}
              className="py-2 text-[13px]"
            >
              {f === 1 ? "อันดับ 1 ไป 4" : "อันดับ 4 ไป 1"}
            </Toggle>
          ))}
        </div>
      </div>
      <Button variant="ghost" disabled={!table} onClick={onPreviewAll}>
        ดูผลครบใน Preview
      </Button>
      <p className="text-[13px] text-gray-500">
        หน้าอันดับจะขึ้นจอแบบยังไม่เปิดผล แล้วกดเปิดทีละอันดับ
        แก้คะแนนตรงนี้มีผลเฉพาะบนจอ ไม่เปลี่ยนคะแนนในระบบ{" "}
        <Link
          href="/admin/sport/edit"
          target="_blank"
          className="text-sky hover:underline"
        >
          แก้คะแนนในระบบ
        </Link>
      </p>
    </div>
  );
}

function MatchSettings({
  match,
  board,
  pending,
  onFade,
}: {
  match: MatchView | null;
  board: BoardConfig;
  pending: boolean;
  onFade: (scene: Scene) => void;
}) {
  if (!match) {
    return (
      <div className="grid gap-3 text-[14px] text-gray-600">
        <p>
          ยังไม่มีการแข่งขันเปิดอยู่ ฉากนี้จะเปลี่ยนเป็น Active
          เองเมื่อมีการสร้างแมตช์
        </p>
        <Link
          href="/console/match"
          className="text-sky font-medium hover:underline"
        >
          ไปสร้างการแข่งขัน
        </Link>
      </div>
    );
  }
  const sport = SPORTS[match.sport];
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5 text-[14px]">
        <span className="font-medium text-gray-900">
          {sport.labelTh}
          {match.roundLabel ? ` · ${match.roundLabel}` : ""}
        </span>
        <span className="flex items-center gap-2 text-gray-600">
          <HouseDot hex={HOUSE_HEX[match.houseA.key]} />
          {HOUSE_TH[match.houseA.key]} พบ {HOUSE_TH[match.houseB.key]}
          <HouseDot hex={HOUSE_HEX[match.houseB.key]} />
          <span className="ml-auto">{STATUS_TH[match.status]}</span>
        </span>
      </div>
      <div className="grid gap-2">
        <Button
          disabled={pending || board.scene.kind === "match"}
          onClick={() => onFade({ kind: "match" })}
        >
          Fade เข้าหน้าการแข่งขัน
        </Button>
        <Button
          variant="ghost"
          disabled={pending || isRest(board.scene)}
          onClick={() => onFade(board.rest)}
        >
          Fade เข้า {REST_TH[board.rest.kind]}
        </Button>
      </div>
      <p className="text-[13px] text-gray-500">
        สองปุ่มนี้ส่งขึ้นจอทันที คะแนนและเวลาเดินต่อไม่ว่าจอจะแสดงฉากไหน
      </p>
    </div>
  );
}
