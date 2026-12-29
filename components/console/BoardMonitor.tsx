"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { cn } from "@/lib/cn";

const W = 1920;
const H = 1080;

/** A real 1920×1080 board in a frame, scaled down to the column width. */
export function BoardMonitor({
  src,
  title,
  label,
  live = false,
  frameRef,
}: {
  src: string;
  title: string;
  /** What is showing, in words. */
  label: string;
  live?: boolean;
  frameRef?: Ref<HTMLIFrameElement>;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) =>
      setScale(entry.contentRect.width / W),
    );
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-center justify-between gap-3">
        <span className="text-marine flex shrink-0 items-center gap-2 text-[15px] font-semibold">
          <span
            className={cn(
              "size-2.5 rounded-full",
              live ? "bg-gold ring-gold/30 ring-4" : "bg-sky",
            )}
          />
          {title}
        </span>
        <span className="truncate text-[13px] text-gray-500">{label}</span>
      </figcaption>
      <div
        className={cn(
          "overflow-hidden rounded-xl border-[3px] bg-gray-900",
          live ? "border-gold" : "border-sky",
        )}
      >
        <div ref={boxRef} className="relative aspect-video overflow-hidden">
          <iframe
            ref={frameRef}
            src={src}
            title={title}
            tabIndex={-1}
            width={W}
            height={H}
            className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left border-0"
            style={{ transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </figure>
  );
}
