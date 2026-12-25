// The step a street door stands on (notes 3aa19bd8, 16d61410, e98847fd: "not on ground").
//
// A house stands on one level, its wall feet reach down to the pavement (ownGround/placement.ts drapeRange), and its door
// stays on the house's level: where the pavement falls along a front, bare wall showed under the door. The step's foot is
// at the house's own ground level, so it reaches down with the wall; on level ground it is one low step.
import type { ExtraContext, ExtraSink } from './facadeExtraCore.js';

export const DOOR_FOOT = { out: 0.14, over: 0.08, minTopM: 0.05, maxTopM: 0.45, tris: 12, hex: '#a7a29a' } as const;

export interface DoorFootSpan { x: number; hw: number; z0: number }

/** Draw a step under each door of a wall; `dressed`: the wall's parts by id. Returns how many. */
export function doorFeet(c: ExtraContext, s: ExtraSink, doors: readonly DoorFootSpan[], dressed: readonly string[]): number {
  // A stoop, a raised entrance or a shop floor brings its own way up.
  if (!c.groundLevel || c.shopfront || c.stoop || c.rowDress?.stoop || dressed.some(id => /stoop|entrance|porch/.test(id))) return 0;
  let n = 0;
  for (const d of doors) {
    const top = Math.max(c.base + DOOR_FOOT.minTopM, d.z0), a = d.x - d.hw - DOOR_FOOT.over, b = d.x + d.hw + DOOR_FOOT.over;
    if (top > c.base + DOOR_FOOT.maxTopM || a < 0 || b > c.f.len) continue;
    if (s.box(c.f, a, b, 0, DOOR_FOOT.out, c.base, top, DOOR_FOOT.hex)) n++;
  }
  return n;
}
