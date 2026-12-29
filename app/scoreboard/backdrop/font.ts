import { Kanit } from "next/font/google";

// Kept out of lib/fonts.ts so the rest of the app doesn't preload it.
export const kanit = Kanit({
  variable: "--font-kanit",
  weight: "900",
  style: ["normal", "italic"],
  subsets: ["latin", "thai"],
  display: "swap",
});
