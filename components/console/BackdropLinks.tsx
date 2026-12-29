import Link from "next/link";
import { Panel } from "@/components/console/ui";
import {
  BACKDROP_EVENTS,
  pairQuery,
  type HousePair,
} from "@/lib/sport/backdrop";

/** Loads a sport's backdrop into Preview on the display control page. */
export function BackdropLinks({ pair }: { pair: HousePair }) {
  return (
    <Panel className="mt-4" title="Backdrop · ฉากก่อนแข่ง">
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {BACKDROP_EVENTS.map((e) => (
          <li key={e.id}>
            <Link
              href={`/console/display${pairQuery(pair)}&scene=${e.id}`}
              className="hover:border-sky hover:bg-sky-soft flex h-full flex-col rounded-xl border border-gray-200 px-4 py-3 transition-colors"
            >
              <span className="text-marine text-[15px] font-semibold">
                {e.th} {e.division}
              </span>
              <span className="text-[13px] text-gray-500">{e.en}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
