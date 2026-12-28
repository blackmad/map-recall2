// Where the riding screen's cards lie, for the map's names to keep clear of. The cards are drawn over the names, so a
// name placed under one showed its two ends on either side of the card. The old engine's overlay asked the same
// (labels/labelOverlay.ts hudRects); the game's own engine did not until 2026-12-28.

import type { LabelBox } from '../ownMap/labels';

interface Rect { x: number; y: number; width: number; height: number }

export interface HudOwner {
  /** GameState: 4 is riding. */
  state?: number;
  /** The game sheet's logical size, which card rectangles are in. */
  viewport?: { width: number; height: number } | null;
  hud?: { cardRects?(): Rect[] } | null;
  renderer?: { destinationPillRect?: Rect | null } | null;
}

const RIDING = 4;
/** Boxes grow to whole steps of this, px, so a card that slides or grows does not place every name again each frame. */
export const HUD_BOX_STEP = 16;

export function hudBoxes(game: HudOwner | null | undefined, frame: { width: number; height: number }): LabelBox[] {
  const sheet = game?.viewport;
  if (!game || game.state !== RIDING || !sheet?.width || !sheet.height) return [];
  const sx = frame.width / sheet.width, sy = frame.height / sheet.height;
  const pill = game.renderer?.destinationPillRect;
  const boxes = new Map<string, LabelBox>();
  for (const r of [...game.hud?.cardRects?.() ?? [], ...pill ? [pill] : []]) {
    if (!(r.width > 0) || !(r.height > 0)) continue;
    const down = (v: number) => Math.floor(v / HUD_BOX_STEP) * HUD_BOX_STEP, up = (v: number) => Math.ceil(v / HUD_BOX_STEP) * HUD_BOX_STEP;
    const box: LabelBox = [
      Math.max(0, down(r.x * sx)), Math.max(0, down(r.y * sy)),
      Math.min(frame.width, up((r.x + r.width) * sx)), Math.min(frame.height, up((r.y + r.height) * sy)),
    ];
    if (box[0] < box[2] && box[1] < box[3]) boxes.set(box.join(), box);
  }
  return [...boxes.keys()].sort().map(key => boxes.get(key)!);
}
