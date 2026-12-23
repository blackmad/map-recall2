/**
 * Plants, benches and scooters in front of the houses (lane street-realism, 2026-12-22). Pure: no IO, no three.js.
 * Only what was seen on a city panorama is in the extract (scripts/street-life/build-front-greens.ts); nothing is guessed.
 */
import { fromLocal, toLocal } from '../terraces/extract.js';
import { CAR_PAINT_IDS, tileKeyAt, tileOrigin, type CarPaint } from '../parkedCars/extract.js';
import { GREEN_MODEL_IDS, type GreenModelId } from './models.js';

export const FRONT_GREENS_EXTRACT = 'front-greens-v1';
export const FRONT_GREENS_DEFAULT = true;
/** Each item as model, x and y (centimetres from the tile's corner), heading (degrees ccw from east), paint, size in percent. */
export interface GreenTile { version: 1; items: number[][] }
export interface FrontGreen { model: GreenModelId; paint: CarPaint; lng: number; lat: number; yaw: number; scale: number }

export function decodeGreens(key: string, tile: GreenTile): FrontGreen[] {
  const [ox, oy] = tileOrigin(key);
  return tile.items.map(([m, x, y, deg, p, s]) => {
    const [lng, lat] = fromLocal(ox + x / 100, oy + y / 100);
    return { model: GREEN_MODEL_IDS[m], paint: CAR_PAINT_IDS[p], lng, lat, yaw: deg * Math.PI / 180, scale: s / 100 };
  });
}
export function encodeGreens(items: readonly FrontGreen[]): Map<string, GreenTile> {
  const out = new Map<string, GreenTile>();
  for (const g of items) {
    const [x, y] = toLocal(g.lng, g.lat), key = tileKeyAt(x, y), [ox, oy] = tileOrigin(key), deg = ((Math.round(g.yaw * 180 / Math.PI) % 360) + 360) % 360;
    (out.get(key) ?? out.set(key, { version: 1, items: [] }).get(key)!).items.push([GREEN_MODEL_IDS.indexOf(g.model), Math.round((x - ox) * 100), Math.round((y - oy) * 100), deg, CAR_PAINT_IDS.indexOf(g.paint), Math.round(g.scale * 100)]);
  }
  for (const t of out.values()) t.items.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  return out;
}

type P2 = readonly [number, number];
/** The first wall a ray from `from` along `dir` (unit) meets: distance, and the wall's outward normal towards the viewer. */
export function castWall(from: P2, dir: P2, rings: readonly (readonly P2[])[], maxM = 25): { dist: number; normal: [number, number] } | null {
  let best: { dist: number; normal: [number, number] } | null = null;
  for (const r of rings) for (let k = 0; k + 1 < r.length; k++) {
    const a = r[k], ex = r[k + 1][0] - a[0], ey = r[k + 1][1] - a[1], den = dir[0] * ey - dir[1] * ex, l = Math.hypot(ex, ey);
    if (Math.abs(den) < 1e-9 || l < 0.05) continue;
    const wx = a[0] - from[0], wy = a[1] - from[1], t = (wx * ey - wy * ex) / den, s = (wx * dir[1] - wy * dir[0]) / den;
    if (t <= 0.5 || t > maxM || s < 0 || s > 1 || (best && best.dist <= t)) continue;
    const n: [number, number] = [ey / l, -ex / l], sign = n[0] * dir[0] + n[1] * dir[1] > 0 ? -1 : 1;
    best = { dist: t, normal: [n[0] * sign, n[1] * sign] };
  }
  return best;
}
