import { notFound } from "next/navigation";
import { BackdropScreen } from "@/components/scoreboard/backdrop/BackdropScreen";
import { findBackdrop, parsePair } from "@/lib/sport/backdrop";

type Props = {
  params: Promise<{ event: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props) {
  const event = findBackdrop((await params).event);
  if (!event) return {};
  return {
    title: `${event.th}${event.division ? ` ${event.division}` : ""} · CD Sports Day`,
  };
}

export default async function BackdropPage({ params, searchParams }: Props) {
  const [{ event: id }, { a, b }] = await Promise.all([params, searchParams]);
  const event = findBackdrop(id);
  if (!event) notFound();
  return (
    <BackdropScreen key={id} event={event} initialPair={parsePair(a, b)} />
  );
}
