import { RealtimeRefresh } from "@/components/RealtimeRefresh";
import { BoardPreview } from "@/components/scoreboard/BoardPreview";
import { getDisplayMatch } from "@/lib/queries/matches";
import { kanit } from "../font";

export const metadata = { title: "Board preview · CD Sports Day" };

/** Loaded in the console's Preview frame, which tells it what to draw. */
export default async function BoardPreviewPage() {
  const match = await getDisplayMatch();
  // eslint-disable-next-line react-hooks/purity
  const serverNow = Date.now();
  return (
    <div className={kanit.variable}>
      <RealtimeRefresh
        tables={["matches", "match_players"]}
        channelKey="rt-board-preview"
      />
      <BoardPreview match={match} serverNow={serverNow} />
    </div>
  );
}
