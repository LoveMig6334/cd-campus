import Link from "next/link";
import { kanit } from "@/app/scoreboard/font";
import { DisplayStudio } from "@/components/console/DisplayStudio";
import { PageHeader } from "@/components/console/ui";
import { RealtimeRefresh } from "@/components/RealtimeRefresh";
import { getScoreboard } from "@/lib/queries/houses";
import { getBoardConfig, getDisplayMatch } from "@/lib/queries/matches";
import { findBackdrop, parsePair } from "@/lib/sport/backdrop";
import type { HouseScores } from "@/lib/sport/results";
import type { Scene } from "@/lib/sport/scene";

export default async function ConsoleDisplayPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ scene, a, b }, board, match, houses] = await Promise.all([
    searchParams,
    getBoardConfig(),
    getDisplayMatch(),
    getScoreboard(),
  ]);
  const official: HouseScores = { green: 0, purple: 0, orange: 0, pink: 0 };
  for (const h of houses) official[h.house] = h.score;
  const event = typeof scene === "string" ? findBackdrop(scene) : undefined;
  const opening: Scene = event
    ? { kind: "backdrop", event: event.id, pair: parsePair(a, b) }
    : board.scene;

  return (
    <div className={kanit.variable}>
      <RealtimeRefresh
        tables={["matches", "site_config"]}
        channelKey="rt-console-display"
      />
      <PageHeader
        title="Display control · ควบคุมจอ"
        subtitle="เลือกฉากและปรับใน Preview ก่อน จอจริงจะเปลี่ยนเมื่อกดส่งขึ้นจอเท่านั้น"
        actions={
          <Link
            href="/scoreboard"
            target="_blank"
            className="border-sky text-sky hover:bg-sky-soft inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[14px] font-medium transition-colors"
          >
            Open board · เปิดจอจริง
          </Link>
        }
      />
      <DisplayStudio
        board={board}
        match={match}
        opening={opening}
        official={official}
      />
    </div>
  );
}
