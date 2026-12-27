/**
 * Plants along the house fronts in the outline the street panoramas show (lane street-realism, 2026-12-23): each front with
 * plants as a row of leaf tufts, their place along the wall and up it. Read by scripts/street-life/read-fronts.ts, built by
 * build-front-leaves.ts. Pure: no IO, no three.js.
 */
import { fromLocal } from '../terraces/extract.js';
import { tileKeyAt, tileOrigin, type CarPaint } from '../parkedCars/extract.js';
import { CELL_M } from './frontMask.js';
import { TUFTS, type Tuft as TuftId } from './tuft.js';

export const FRONT_LEAVES_EXTRACT = 'front-leaves-v1';
type P2 = readonly [number, number];
/** Metres along the wall and up it to the tuft's middle; `size`: 1 fills a square of two cells. */
export interface Tuft { u: number; z: number; size: number; tone: number; /** How far off the wall, 0 to 3 steps of OUT_M: a shrub is rounder than a climber. */ out: number }
/** Each front as x, y (centimetres from the tile's corner), the way it runs (tenths of a degree ccw from east, the street on its right), and its tufts, three bytes each in base64. */
export interface LeafTile { version: 1; fronts: [number, number, number, string][] }
export interface LeafItem { model: TuftId; paint: CarPaint; lng: number; lat: number; yaw: number; scale: number; z: number }

const OUT_M = 0.13, SHRUB_M = 2, UNIT_M = 0.125, LONGEST = 255, SIZES = [0.55, 0.75, 1, 1.2] as const;
/** The tufts that fill a plant's cells: one per square of two by two cells, in the middle of the cells it holds. */
export function tuftsOf(cells: readonly { u: number; z: number; tone: number }[]): Tuft[] {
  const at = new Map<string, { u: number; z: number; tone: number }[]>();
  for (const c of cells) { const k = `${c.u >> 1},${c.z >> 1}`, l = at.get(k); if (l) l.push(c); else at.set(k, [c]); }
  const mid = (v: number[]) => (v.reduce((a, b) => a + b, 0) / v.length + 0.5) * CELL_M;
  const has = (u: number, z: number) => at.has(`${u},${z}`), steps = (u: number, z: number, du: number, dz: number) => { let n = 0; while (n < 3 && has(u + du * (n + 1), z + dz * (n + 1))) n++; return n; };
  return [...at].map(([k, l]) => {
    const [u, z] = k.split(',').map(Number); let top = z; while (has(u, top + 1)) top++;
    return { u: mid(l.map(c => c.u)), z: mid(l.map(c => c.z)), size: SIZES[Math.min(2, l.length - 1)], tone: l.map(c => c.tone).sort((a, b) => a - b)[l.length >> 1], out: (top + 1) * 2 * CELL_M > SHRUB_M ? 0 : Math.min(3, 1 + Math.min(steps(u, z, -1, 0), steps(u, z, 1, 0)), 1 + steps(u, z, 0, 1)) };
  });
}
/** The highest a plant's lowest leaves may be read and still grow from the ground: a pot, a bicycle or a parked car hid the rest. */
const GROWS_CELLS = 6, SCRAP_CELLS = 6;
/** A plant's cells, each part of it that hangs together brought down to the ground where its lowest leaves are; a scrap high on a wall goes. `shut(u)`: a door is there. */
export function grounded<T extends { u: number; z: number }>(cells: readonly T[], shut: (u: number) => boolean = () => false): T[] {
  const at = new Map(cells.map(c => [`${c.u},${c.z}`, c])), out: T[] = [];
  for (const first of cells) {
    if (!at.delete(`${first.u},${first.z}`)) continue;
    const part = [first]; for (const c of part) for (const u of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const k = `${c.u + u},${c.z + z}`, next = at.get(k); if (next) { at.delete(k); part.push(next); } }
    const foot = Math.min(...part.map(c => c.z)); if (foot > GROWS_CELLS && part.length < SCRAP_CELLS) continue;
    out.push(...part); if (!foot || foot > GROWS_CELLS) continue;
    const lowest = new Map<number, T>(); for (const c of part) if (c.z < (lowest.get(c.u)?.z ?? 99)) lowest.set(c.u, c);
    for (const c of lowest.values()) if (c.z <= foot + 2 && !shut(c.u)) for (let z = 0; z < c.z; z++) out.push({ ...c, z });
  }
  return out;
}
export function encodeFronts(fronts: readonly { a: P2; b: P2; tufts: readonly Tuft[] }[]): Map<string, LeafTile> {
  const out = new Map<string, LeafTile>();
  for (const { a, b, tufts } of fronts) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], piece = LONGEST * UNIT_M, by = new Map<number, Tuft[]>();
    for (const t of tufts) { const k = Math.floor(t.u / piece), q = by.get(k); if (q) q.push(t); else by.set(k, [t]); }
    for (const [k, list] of by) {
      const x = a[0] + dir[0] * k * piece, y = a[1] + dir[1] * k * piece, key = tileKeyAt(x, y), [ox, oy] = tileOrigin(key), tile = out.get(key) ?? out.set(key, { version: 1, fronts: [] }).get(key)!;
      const bytes = [...list].sort((p, q) => p.u - q.u || p.z - q.z).flatMap(t => [Math.min(LONGEST, Math.round((t.u - k * piece) / UNIT_M)), Math.round(t.z / UNIT_M), t.out * 16 + SIZES.indexOf(t.size as 1) * 4 + t.tone]);
      tile.fronts.push([Math.round((x - ox) * 100), Math.round((y - oy) * 100), (Math.round(Math.atan2(dir[1], dir[0]) * 1800 / Math.PI) + 3600) % 3600, btoa(String.fromCharCode(...bytes))]);
    }
  }
  for (const t of out.values()) t.fronts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return out;
}
/** The drawn wall stands up to 0.2 m proud of its footprint. */
const PROUD_M = 0.16, OFF_GRID_M = 0.18;
export function decodeLeaves(key: string, tile: LeafTile): LeafItem[] {
  const [ox, oy] = tileOrigin(key), out: LeafItem[] = [];
  for (const [x, y, deg, text] of tile.fronts) {
    // A tuft has +y off the wall, so its +x runs against the front: the street is on the front's right.
    const t = deg * Math.PI / 1800, dx = Math.cos(t), dy = Math.sin(t), bytes = atob(text);
    for (let i = 0; i + 2 < bytes.length; i += 3) {
      // A little off the grid the photo was read on, or a whole wall of them shows its squares.
      const h = Math.imul(bytes.charCodeAt(i) * 257 + bytes.charCodeAt(i + 1) + x, 2654435761) >>> 0, u = bytes.charCodeAt(i) * UNIT_M + ((h & 255) / 255 - 0.5) * OFF_GRID_M, z = bytes.charCodeAt(i + 1) * UNIT_M + (((h >>> 8) & 255) / 255 - 0.5) * OFF_GRID_M, last = bytes.charCodeAt(i + 2), off = PROUD_M + (last >> 4) * OUT_M, scale = SIZES[(last >> 2) & 3] * (0.94 + 0.02 * ((bytes.charCodeAt(i) * 7 + bytes.charCodeAt(i + 1) * 3) % 7));
      const [lng, lat] = fromLocal(ox + x / 100 + dx * u + dy * off, oy + y / 100 + dy * u - dx * off);
      out.push({ model: TUFTS[(last & 3) * 2 + ((bytes.charCodeAt(i) >> 2) + (bytes.charCodeAt(i + 1) >> 2)) % 2], paint: 'black', lng, lat, yaw: t + Math.PI, scale, z });
    }
  }
  return out;
}
/** 0 deep, 1 middle, 2 light: from the leaf's hue, which shade changes less than its brightness. */
export function leafTone(r: number, g: number, b: number): number { const l = (r + g + b) / 3; return r / g > 0.93 ? 2 : (g - b) / l < 0.24 ? 0 : 1; }
