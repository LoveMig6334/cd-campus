import type { ReactNode } from "react";
import { kanit } from "../font";

/** Kanit Black is the poster face — loaded only for the backdrops. */
export default function BackdropLayout({ children }: { children: ReactNode }) {
  return <div className={kanit.variable}>{children}</div>;
}
