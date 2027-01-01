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
import { urlParams } from '../urlParams.js';

/** A pavement less than this below the base is left alone, metres (a kerb, a step at the door). */
export const SHOP_DROP_MIN_M = 0.12;
/** The same for a shop with bikes standing before its front, metres: a hand's breadth shows under a tyre. */
export const BIKE_LEVEL_MIN_M = 0.03;
/** Such a shop rises at most this much to its own pavement, metres. */
export const BIKE_RAISE_M = 0.4;
/** The other walls may stand this much under their ground at most, metres (under a shop window's 0.6 m panel; 0.3 left the Hazenstraat bench 23 cm up). */
export const SHOP_BURY_M = 0.5;
/**
 * The same for a house, whose fronts are all its walls on a street: what is left are yards, and a raised yard (a garage
 * deck) held whole blocks a metre above their own pavement, doors and all (note e98847fd, Weteringschans).
 */
export const YARD_BURY_M = 1.5;
/** Where a building's fronts are ([lng, lat] each), how far its other walls may stand under their ground, and `level` when bikes
 *  stand before its shop (shopFrontBase). */
export type FrontPoints = [number, number][] & { buryM?: number; level?: boolean };
/** Walls shorter than this are no shop wall, metres. */
const WALL_MIN_M = 1.5;
/** Share of the other walls' samples that may lie over the limit (a bush bed, a parapet). */
const BURY_SHARE = 0.1;

export function shopBaseOn(): boolean {
  const flag = (globalThis as any).__shopBase;
  if (flag !== undefined) return flag !== false;
  return typeof location === 'undefined' || urlParams(location.search).get('shopBase') !== '0';
}

/**
 * The base of a building whose fronts are at `fronts` (local metres: a shop's point, a street wall's middle), given the
 * base all its walls ask for: the median ground before the wall nearest each front, the highest of those (no front may
 * sink: Papenbrugsteeg's La Vie stands on the higher street of a pand whose main shop is on the lower one), never above
 * `base` nor below what `buryM` allows the other walls. `level`: a shop with bikes before it, which stands on its own
 * pavement to BIKE_LEVEL_MIN_M, up as well as down (note 3f050446, "bikes intersecting with ground": Haarlemmerdijk's
 * bike shop stood 15 cm under its pavement; of 263 bike shops 78 had their bikes over 5 cm up in the air, 10 as deep in it).
 */
export function shopFrontBase(ring: readonly Vec2[], fronts: readonly Vec2[], base: number, height: HeightFn, buryM = SHOP_BURY_M, level = false): number {
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const out = area > 0 ? 1 : -1, walls: { a: Vec2; ux: number; uy: number; len: number; zs: number[] }[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = hypot2(b[0] - a[0], b[1] - a[1]);
    if (len < WALL_MIN_M) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = uy * out * FRONT_OUT_M, ny = -ux * out * FRONT_OUT_M;
    const zs: number[] = [], n = Math.max(3, Math.min(24, Math.round(len)));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * len, z = height(a[0] + ux * t + nx, a[1] + uy * t + ny); if (Number.isFinite(z)) zs.push(z); }
    if (zs.length) walls.push({ a, ux, uy, len, zs: zs.sort((p, q) => p - q) });
  }
  if (!walls.length || !fronts.length) return base;
  const own = new Set<(typeof walls)[number]>();
  for (const [px, py] of fronts) {
    let best = walls[0], bestD = Infinity;
    for (const w of walls) {
      const along = Math.max(0, Math.min(w.len, (px - w.a[0]) * w.ux + (py - w.a[1]) * w.uy));
      const d = hypot2(w.a[0] + w.ux * along - px, w.a[1] + w.uy * along - py);
      if (d < bestD) { bestD = d; best = w; }
    }
    own.add(best);
  }
  let to = -Infinity;
  for (const w of own) to = Math.max(to, w.zs[w.zs.length >> 1]);
  const rest = walls.filter(w => !own.has(w)).flatMap(w => w.zs).sort((a, b) => a - b);
  if (rest.length) to = Math.max(to, rest[Math.min(rest.length - 1, Math.floor(rest.length * (1 - BURY_SHARE)))] - buryM);
  if (level) return Math.abs(to - base) > BIKE_LEVEL_MIN_M ? Math.min(to, base + BIKE_RAISE_M) : base;
  return to < base - SHOP_DROP_MIN_M ? to : base;
}

/**
 * Where a building's fronts are ([lng, lat] each): its shops' points (the template row, and every unit of a pand of
 * several), and the street walls of a house or shop that stood too high (houseFronts.ts stamps `frontAt`); null for the rest.
 */
export function frontPointsOf(p: Record<string, unknown> | null | undefined): FrontPoints | null {
  if (!p) return null;
  const out: FrontPoints = [], row = p.shopTemplate;
  if (Array.isArray(row) && Number.isFinite(row[1]) && Number.isFinite(row[2])) { out.push([row[1], row[2]]); if (row[0] === 'bike') out.level = true; }
  if (Array.isArray(p.shopUnits)) for (const u of p.shopUnits) if (Array.isArray(u) && u.slice(1, 5).every(Number.isFinite)) out.push([(u[1] + u[3]) / 2, (u[2] + u[4]) / 2]);
  // A shop is only in that table when nothing but its yard held it up (122 of 11,109, 2026-12-25): all its street walls count.
  if (Array.isArray(p.frontAt)) { for (const q of p.frontAt) if (Array.isArray(q)) out.push([q[0], q[1]]); out.buryM = YARD_BURY_M; }
  return out.length ? out : null;
}
