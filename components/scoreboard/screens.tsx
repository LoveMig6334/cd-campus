import type { MatchView } from "@/lib/types";
import {
  clockOfMatch,
  deriveFlags,
  displayClockSeconds,
  formatClock,
  formatOfMatch,
  headlineScore,
  isTimed,
  periodLabel,
  periodRemainingSeconds,
  shotClockRemaining,
  SPORTS,
  stateOfMatch,
} from "@/lib/sport/rules";
import { contrastText, HOUSE_HEX } from "@/lib/sport/colors";
import { cn } from "@/lib/cn";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

const MARQUEE_TEXT = "Sports Day · กีฬาสี ★ ";

/** Value keyed to its content: a change remounts it and it rolls up. */
function Roll({
  value,
  className,
}: {
  value: string | number;
  className?: string;
}) {
  return (
    // The clip window is padded outward (and margin-compensated) so italic
    // serif digits, which overhang their em box, aren't cut at the edges.
    <span
      className={cn(
        "-m-[0.2em] inline-block overflow-hidden p-[0.2em]",
        className,
      )}
    >
      <span
        key={String(value)}
        className="inline-block animate-[sb-tick-up_0.35s_ease-out]"
      >
        {value}
      </span>
    </span>
  );
}

/** Clock digits keyed by value so a change remounts the digit and it rolls up. */
function RollingClock({ now }: { now: number }) {
  const d = new Date(now);
  const digits = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  return (
    <div className="border-line bg-paper flex items-baseline gap-3 border-[1.5px] px-6 py-2 font-mono font-semibold tabular-nums [box-shadow:5px_5px_0_var(--color-blue)]">
      <span className="text-mute-700 text-[3.64vh]">เวลา</span>
      <span className="flex text-[6.19vh] tracking-[0.12em]">
        {digits.split("").map((ch, i) => (
          <span key={i} className="inline-block overflow-hidden">
            <span
              key={ch}
              className="inline-block animate-[sb-tick-up_0.3s_ease-out]"
            >
              {ch}
            </span>
          </span>
        ))}
      </span>
      <span className="text-mute-700 text-[3.64vh]">น.</span>
    </div>
  );
}

/** Sports Day holding screen. */
export function IdleScreen({ now }: { now: number }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-[3vh] overflow-hidden">
      {/* Ambient dot field: two halftone layers drifting at parallax speeds */}
      <div aria-hidden className="absolute -inset-24 z-0">
        <div className="sb-dots-ink absolute inset-0 animate-[sb-drift-a_8s_linear_infinite] opacity-60" />
        <div className="sb-dots-blue absolute inset-0 animate-[sb-drift-b_13s_linear_infinite] opacity-50" />
      </div>

      <div className="text-blue-deep absolute top-[3.5vh] z-10 animate-[sb-drop_0.6s_ease-out_both] font-mono text-[2.8vh] tracking-[0.3em] uppercase">
        ★ CD Smart Campus · Sports Day ★
      </div>

      <div className="z-10 flex flex-col items-center gap-[3vh]">
        <div className="font-display animate-[sb-pop_0.6s_ease-out_0.15s_both] text-center text-[14vh] leading-tight font-semibold italic">
          การแข่งขันกีฬาสี
        </div>

        {/* Bobbing house dots, staggered */}
        <div className="flex gap-[1.8vw]">
          {(["green", "purple", "orange", "pink"] as const).map((k, i) => (
            <span
              key={k}
              className="border-line inline-block size-[5.76vh] animate-[sb-bob_2.2s_ease-in-out_infinite] rounded-full border-[2px]"
              style={{
                background: HOUSE_HEX[k],
                animationDelay: `${i * 0.22}s`,
              }}
            />
          ))}
        </div>

        <div className="text-mute-700 font-mono text-[3.08vh] tracking-[0.22em] uppercase">
          No match in progress · ยังไม่มีการแข่งขัน
        </div>

        <RollingClock now={now} />
      </div>

      {/* Scrolling ticker (leftward) */}
      <div className="bg-ink text-yellow absolute bottom-0 z-10 w-full overflow-hidden py-[1.1vh]">
        <div className="flex w-max animate-[sb-marquee_40s_linear_infinite] whitespace-nowrap">
          <span className="font-mono text-[3.64vh] tracking-[0.3em] uppercase">
            {MARQUEE_TEXT.repeat(12)}
          </span>
          <span
            aria-hidden
            className="font-mono text-[3.64vh] tracking-[0.3em] uppercase"
          >
            {MARQUEE_TEXT.repeat(12)}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Zine board for set sports (volleyball, badminton). */
export function MatchScreen({ match, now }: { match: MatchView; now: number }) {
  const config = SPORTS[match.sport];
  const timed = isTimed(config);
  const format = formatOfMatch(match);
  const state = stateOfMatch(match);
  const flags = deriveFlags(config, format, state);
  const pre = match.status === "scheduled";
  const finished = match.status === "finished";
  // Sets won for set sports; total points for timed sports.
  const won = headlineScore(config, state, finished);
  const currentSet = match.sets[match.currentSet - 1];

  const clockFields = clockOfMatch(match);
  const clock = formatClock(
    displayClockSeconds(config, format, clockFields, now),
  );
  const periodOver =
    timed &&
    !pre &&
    !finished &&
    periodRemainingSeconds(config, format, clockFields, now) === 0;
  const bonusAt = config.kind === "timed" ? config.foulBonusAt : Infinity;
  const shotClock =
    timed && !pre && !finished ? shotClockRemaining(match, now) : null;
  const shotClockHouse =
    match.shotClockTeam === "a"
      ? match.houseA
      : match.shotClockTeam === "b"
        ? match.houseB
        : null;
  // One column per possible set; timed sports also show any overtime played.
  const stripColumns = timed
    ? Math.max(match.bestOf, match.sets.length)
    : match.bestOf;

  const teams = [
    { team: "a" as const, info: match.houseA },
    { team: "b" as const, info: match.houseB },
  ];

  const panels = teams.map(({ team, info }) => {
    const bg = HOUSE_HEX[info.key];
    const fg = contrastText(bg);
    const isWinner = finished && match.winner === team;
    const dimmed = finished && match.winner !== null && !isWinner;
    return (
      <section
        key={team}
        className={cn(
          "flex flex-col items-center justify-center gap-[2vh] border-[1.5px]",
          "border-line transition-opacity",
          team === "a"
            ? "animate-[sb-slam-left_0.55s_ease-out_both]"
            : "animate-[sb-slam-right_0.55s_ease-out_both]",
          dimmed && "opacity-50",
        )}
        style={{ background: bg, color: fg }}
      >
        <div className="flex items-center gap-3 font-mono text-[2.6vh] tracking-[0.24em] uppercase">
          {info.nameEn} · {info.nameTh}
          {!timed && !pre && !finished && match.serving === team && (
            <span
              aria-label="Serving"
              title="Serving"
              className="inline-block size-[1.6vh] animate-pulse rounded-full"
              style={{ background: fg }}
            />
          )}
        </div>

        {isWinner && (
          <div className="font-display border-b-[3px] border-current text-[5vh] italic">
            Winner · ชนะ
          </div>
        )}

        {pre ? (
          <div className="font-display text-[14vh] leading-none italic">—</div>
        ) : (
          <div className="font-display text-[28vh] leading-none italic tabular-nums">
            <Roll value={timed ? won[team] : currentSet[team]} />
          </div>
        )}

        {timed && !pre && (
          <div className="flex items-center gap-[1.2vw]">
            <span className="font-mono text-[2vh] tracking-[0.3em] uppercase opacity-85">
              Fouls · ฟาล์ว
            </span>
            <span
              className={cn(
                "border-line font-display grid min-w-[8vh] place-items-center border-[1.5px] px-[1vw] py-[0.3vh] text-[7vh] leading-none italic tabular-nums",
                match.fouls[team] >= bonusAt
                  ? "bg-house-pink text-white"
                  : "bg-ink text-house-green",
              )}
            >
              <Roll value={match.fouls[team]} />
            </span>
          </div>
        )}
      </section>
    );
  });

  return (
    <div className="flex h-full flex-col">
      {/* Top band: sport eyebrow + match clock */}
      <header className="flex animate-[sb-drop_0.5s_ease-out_0.2s_both] flex-col items-center gap-[1.2vh] px-[2vw] pt-[2.4vh] pb-[1.6vh]">
        <div className="text-blue-deep text-center font-mono text-[2vh] tracking-[0.3em] uppercase">
          ★ {config.labelEn} · {config.labelTh}
          {match.roundLabel ? ` · ${match.roundLabel}` : ""}
          {match.venue ? ` · ${match.venue}` : ""} ★
        </div>

        {pre ? (
          <div className="flex items-baseline gap-4">
            <span className="font-display text-[6vh] leading-none italic">
              Starting soon
            </span>
            <span className="text-mute-700 font-mono text-[2.2vh] tracking-[0.22em] uppercase">
              เริ่มเร็ว ๆ นี้
              {match.scheduledAt &&
                ` · ${new Date(match.scheduledAt).toLocaleTimeString("en-GB", {
                  timeZone: "Asia/Bangkok",
                  hour: "2-digit",
                  minute: "2-digit",
                })}`}
            </span>
          </div>
        ) : finished ? (
          <div className="flex items-baseline gap-4">
            <span className="font-display text-[6vh] leading-none italic">
              จบการแข่งขัน
            </span>
            <span className="text-mute-700 font-mono text-[2.2vh] tracking-[0.22em] uppercase">
              Final · {won.a}–{won.b}
              {timed ? "" : " sets"}
            </span>
          </div>
        ) : (
          <div
            className={cn(
              "border-line bg-ink text-yellow border-[1.5px] px-[2.4vw] py-[0.8vh] font-mono text-[6vh] leading-none tracking-[0.2em] tabular-nums",
              periodOver && "text-house-pink animate-pulse",
            )}
          >
            {clock}
          </div>
        )}
      </header>

      {/* Middle: team panels + sets-won center rail */}
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_auto_1fr] px-[1.2vw]">
        {panels[0]}

        <div className="flex min-w-[16vw] animate-[sb-pop_0.5s_ease-out_0.35s_both] flex-col items-center justify-center gap-[2vh] px-[1.6vw]">
          {timed ? (
            <>
              <div className="text-mute-700 font-mono text-[1.8vh] tracking-[0.26em] uppercase">
                Period · ควอเตอร์
              </div>
              <div className="border-line bg-ink text-yellow font-display grid min-w-[12vw] place-items-center border-[1.5px] px-[1.6vw] py-[1vh] text-[9vh] leading-none italic">
                {pre ? "—" : periodLabel(config, format, match.currentSet)}
              </div>
              <div className="text-mute-500 font-mono text-[1.6vh] tracking-[0.2em] uppercase">
                {match.bestOf} × {match.periodMinutes} min
              </div>
              {shotClock !== null && shotClockHouse && (
                <div className="flex flex-col items-center gap-[0.5vh]">
                  <div className="text-mute-700 font-mono text-[1.6vh] tracking-[0.26em] uppercase">
                    Shot clock
                  </div>
                  <div
                    className={cn(
                      "border-line font-display grid min-w-[10vw] place-items-center border-[1.5px] px-[1.4vw] py-[0.6vh] text-[11vh] leading-none italic tabular-nums",
                      shotClock <= 5 &&
                        "bg-house-pink! animate-pulse text-white!",
                    )}
                    style={{
                      background: HOUSE_HEX[shotClockHouse.key],
                      color: contrastText(HOUSE_HEX[shotClockHouse.key]),
                    }}
                  >
                    {shotClock}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="text-mute-700 font-mono text-[1.8vh] tracking-[0.26em] uppercase">
                Sets won · เซต
              </div>
              <div className="flex items-center gap-[1.6vw]">
                {teams.map(({ team, info }) => {
                  const bg = HOUSE_HEX[info.key];
                  return (
                    <span
                      key={team}
                      className="border-line font-display grid size-[9vh] place-items-center border-[1.5px] text-[6vh] italic tabular-nums"
                      style={{ background: bg, color: contrastText(bg) }}
                    >
                      <Roll value={won[team]} />
                    </span>
                  );
                })}
              </div>
              <div className="text-mute-500 font-mono text-[1.6vh] tracking-[0.2em] uppercase">
                Set {match.currentSet} · Best of {match.bestOf} · to{" "}
                {match.pointsToWin}
              </div>
            </>
          )}

          {match.status === "paused" && (
            <div className="border-line bg-paper text-mute-700 border-[1.5px] px-4 py-2 font-mono text-[2vh] tracking-[0.24em] uppercase">
              ‖ Paused · พัก
            </div>
          )}
          {!finished && flags.deuce && (
            <div className="bg-yellow text-ink border-line animate-pulse border-[1.5px] px-5 py-2 font-mono text-[2.4vh] tracking-[0.24em] uppercase">
              Deuce · ดิวส์
            </div>
          )}
          {!finished && flags.matchPoint && (
            <div className="bg-ink text-yellow px-5 py-2 font-mono text-[2.4vh] tracking-[0.24em] uppercase">
              Match point
            </div>
          )}
          {!finished && !flags.matchPoint && flags.setPoint && (
            <div className="bg-ink text-paper px-5 py-2 font-mono text-[2vh] tracking-[0.24em] uppercase">
              Set point
            </div>
          )}
        </div>

        {panels[1]}
      </div>

      {/* Bottom: numbered set-history strip, one column per possible set */}
      <footer
        className="grid animate-[sb-rise_0.5s_ease-out_0.25s_both] gap-[0.8vw] px-[1.2vw] py-[1.8vh]"
        style={{ gridTemplateColumns: `repeat(${stripColumns}, 1fr)` }}
      >
        {Array.from({ length: stripColumns }, (_, i) => {
          const set = match.sets[i];
          const isCurrent = !pre && !finished && i === match.currentSet - 1;
          const isDone =
            set !== undefined &&
            (i < match.currentSet - 1 ||
              (finished && i === match.currentSet - 1));
          return (
            <div key={i} className="flex flex-col items-center gap-[0.6vh]">
              <div
                className={cn(
                  "font-mono text-[1.8vh] tracking-[0.2em] underline underline-offset-4",
                  isCurrent ? "text-blue-deep" : "text-mute-700",
                )}
              >
                {timed ? periodLabel(config, format, i + 1) : i + 1}
              </div>
              <div
                className={cn(
                  "border-line w-full border-[1.5px] py-[0.8vh] text-center font-mono text-[3.6vh] leading-none tracking-[0.14em] tabular-nums",
                  isCurrent
                    ? "bg-yellow text-ink"
                    : isDone
                      ? "bg-paper text-ink"
                      : "bg-paper text-mute-300",
                )}
              >
                {set === undefined ? (
                  ":"
                ) : isCurrent ? (
                  <Roll value={`${set.a}:${set.b}`} />
                ) : (
                  `${set.a}:${set.b}`
                )}
              </div>
            </div>
          );
        })}
      </footer>
    </div>
  );
}
