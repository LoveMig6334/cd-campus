import Link from "next/link";
import { BackdropArt } from "@/components/scoreboard/backdrop/BackdropArt";
import { BACKDROP_EVENTS, pairQuery, parsePair } from "@/lib/sport/backdrop";

export const metadata = { title: "Backdrops · CD Sports Day" };

export default async function BackdropIndexPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { a, b } = await searchParams;
  const pair = parsePair(a, b);
  return (
    <main className="mx-auto min-h-screen max-w-[1400px] px-5 py-8 sm:px-8">
      <h1 className="text-[30px] leading-tight font-semibold">
        Backdrop กีฬาวันจบ
      </h1>
      <p className="text-mute-500 mt-1 text-[15px]">
        เลือกกีฬา แล้วเลือกคู่สีที่ด้านล่างของจอ
      </p>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2">
        {BACKDROP_EVENTS.map((e) => (
          <li key={e.id}>
            <Link
              href={`/scoreboard/backdrop/${e.id}${pairQuery(pair)}`}
              className="group block"
            >
              <span className="bd-still border-line block aspect-video overflow-hidden border-[1.5px] transition-[box-shadow,translate] group-hover:-translate-0.5 group-hover:[box-shadow:6px_6px_0_var(--color-ink)]">
                <BackdropArt event={e} pair={pair} />
              </span>
              <span className="mt-2 flex items-baseline justify-between gap-3">
                <span className="text-[18px] font-semibold">
                  {e.th} {e.division}
                </span>
                <span className="text-mute-500 text-[14px]">{e.en}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
