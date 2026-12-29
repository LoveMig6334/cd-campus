import {
  parseScene,
  parseTransition,
  type Scene,
  type Transition,
} from "./scene";

/** Same-origin messages between /console/display and its preview frame. */
export const PREVIEW_READY = "cd-board-preview-ready";
export const PREVIEW_SHOW = "cd-board-preview-show";

export type PreviewShow = {
  type: typeof PREVIEW_SHOW;
  scene: Scene;
  /** Present when rehearsing: start on `from`, then transition to `scene`. */
  rehearse?: { from: Scene; transition: Transition };
};

export function parsePreviewShow(data: unknown): PreviewShow | null {
  if (data === null || typeof data !== "object") return null;
  const d = data as Partial<PreviewShow>;
  const scene = parseScene(d.scene);
  if (d.type !== PREVIEW_SHOW || !scene) return null;
  const from = parseScene(d.rehearse?.from);
  const transition = parseTransition(d.rehearse?.transition);
  return {
    type: PREVIEW_SHOW,
    scene,
    rehearse: from && transition ? { from, transition } : undefined,
  };
}
