// A shop stands on the pavement at its own door (note 28579dad, Hazenstraat: "why floating bench").
//
// placement.ts frontBase stands a building on the high ground outside its walls, so that no street wall is buried. On a
// corner house or one between two streets that is the other street: the shop's own pavement lies lower, its wall is
// drawn down to it (drapeRange), and everything that stands before the front (bench, bikes, plants, tables) stays at the
// base, in the air. Here the base comes down to the pavement before the shop's wall, as long as that covers no other
// open wall by more than SHOP_BURY_M. `?shopBase=0` turns it off.
import { FRONT_OUT_M } from './placement.js';
import type { HeightFn, Vec2 } from './surface.js';
import { hypot2 } from '../hypot2.js';

/** A pavement less than this below the base is left alone, metres (a kerb, a step at the door). */
export const SHOP_DROP_MIN_M = 0.12;
/** The other walls may stand this much under their ground at most, metres (under a shop window's 0.6 m panel; 0.3 left the Hazenstraat bench 23 cm up). */
export const SHOP_BURY_M = 0.5;
/** Walls shorter than this are no shop wall, metres. */
const WALL_MIN_M = 1.5;
/** Share of the other walls' samples that may lie over the limit (a bush bed, a parapet). */
const BURY_SHARE = 0.1;

export function shopBaseOn(): boolean {
  const flag = (globalThis as any).__shopBase;
  if (flag !== undefined) return flag !== false;
  return typeof location === 'undefined' || new URLSearchParams(location.search).get('shopBase') !== '0';
}

/**
 * The base of a building with a shop at `shop` (local metres), given the base its walls ask for: the median ground
 * before the wall nearest the shop, never above `base` nor below what SHOP_BURY_M allows the other walls.
 */
export function shopFrontBase(ring: readonly Vec2[], shop: Vec2, base: number, height: HeightFn): number {
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const out = area > 0 ? 1 : -1, walls: { d: number; zs: number[] }[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = hypot2(b[0] - a[0], b[1] - a[1]);
    if (len < WALL_MIN_M) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = uy * out * FRONT_OUT_M, ny = -ux * out * FRONT_OUT_M;
    const along = Math.max(0, Math.min(len, (shop[0] - a[0]) * ux + (shop[1] - a[1]) * uy));
    const zs: number[] = [], n = Math.max(3, Math.min(24, Math.round(len)));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * len, z = height(a[0] + ux * t + nx, a[1] + uy * t + ny); if (Number.isFinite(z)) zs.push(z); }
    if (zs.length) walls.push({ d: hypot2(a[0] + ux * along - shop[0], a[1] + uy * along - shop[1]), zs });
  }
  if (!walls.length) return base;
  const own = walls.reduce((a, b) => b.d < a.d ? b : a), front = own.zs.sort((a, b) => a - b)[own.zs.length >> 1];
  const rest = walls.filter(w => w !== own).flatMap(w => w.zs).sort((a, b) => a - b);
  const high = rest.length ? rest[Math.min(rest.length - 1, Math.floor(rest.length * (1 - BURY_SHARE)))] : front;
  const to = Math.max(front, high - SHOP_BURY_M);
  return to < base - SHOP_DROP_MIN_M ? to : base;
}
