import Link from "next/link";
import { kanit } from "@/app/scoreboard/font";
import { DisplayStudio } from "@/components/console/DisplayStudio";
import { PageHeader } from "@/components/console/ui";
import { RealtimeRefresh } from "@/components/RealtimeRefresh";
import { getBoardConfig, getDisplayMatch } from "@/lib/queries/matches";
import { findBackdrop, parsePair } from "@/lib/sport/backdrop";
import type { Scene } from "@/lib/sport/scene";

export default async function ConsoleDisplayPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ scene, a, b }, board, match] = await Promise.all([
    searchParams,
    getBoardConfig(),
    getDisplayMatch(),
  ]);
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
      <DisplayStudio board={board} match={match} opening={opening} />
    </div>
  );
}
