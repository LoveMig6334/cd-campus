import { ScoreboardDisplay } from "@/components/scoreboard/ScoreboardDisplay";
import { getBoardConfig, getDisplayMatch } from "@/lib/queries/matches";
import { kanit } from "./font";

export const metadata = {
  title: "Live Scoreboard · CD Sports Day",
};

export default async function ScoreboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ monitor }, match, board] = await Promise.all([
    searchParams,
    getDisplayMatch(),
    getBoardConfig(),
  ]);
  // Server components render once per request here (cookies() makes the route
  // dynamic) — the request timestamp is intentional, not a purity hazard.
  // eslint-disable-next-line react-hooks/purity
  const serverNow = Date.now();
  return (
    <div className={kanit.variable}>
      <ScoreboardDisplay
        match={match}
        board={board}
        serverNow={serverNow}
        monitor={monitor === "1"}
      />
    </div>
  );
}
