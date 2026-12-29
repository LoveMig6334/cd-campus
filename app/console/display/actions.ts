"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { getAdminActiveMatch, getBoardConfig } from "@/lib/queries/matches";
import {
  BOARD_CONFIG_KEY,
  boardConfigValue,
  isRest,
  parseScene,
  parseTransition,
} from "@/lib/sport/scene";

// Same deviation as MatchActionResult: called from a client control surface
// that has to show the outcome in place.
export type SendResult = { ok: true } | { ok: false; error: string };

/** Put a scene on air. The board plays the transition when it picks this up. */
export async function sendToBoard(
  sceneInput: unknown,
  transitionInput: unknown,
): Promise<SendResult> {
  const admin = await requireAdmin();
  const scene = parseScene(sceneInput);
  const transition = parseTransition(transitionInput);
  if (!scene || !transition) return { ok: false, error: "ฉากนี้ตั้งค่าไม่ครบ" };
  if (scene.kind === "match" && !(await getAdminActiveMatch())) {
    return { ok: false, error: "ยังไม่มีการแข่งขันเปิดอยู่" };
  }

  // The last holding screen sent is where the board rests after a match.
  const rest = isRest(scene) ? scene : (await getBoardConfig()).rest;
  const db = await createClient();
  const { error } = await db.from("site_config").upsert(
    {
      key: BOARD_CONFIG_KEY,
      value: boardConfigValue({ scene, transition, rest }),
      updated_by_admin_id: admin.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
  if (error) return { ok: false, error: error.message };

  revalidatePath("/scoreboard");
  revalidatePath("/console/display");
  return { ok: true };
}
