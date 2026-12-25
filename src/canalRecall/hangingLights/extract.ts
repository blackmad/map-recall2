/**
 * The street lamps that hang on wires over Amsterdam's streets, and those wires, at the places the city's lighting register
 * gives (lane street-realism, 2026-12-23). Built by scripts/street-life/build-hanging-lights.ts. Pure: no IO, no three.js.
 */
import { tileKeyAt, tileOrigin, type CarPaint } from '../parkedCars/extract.js';
import { fromLocal } from '../terraces/extract.js';

export const HANGING_LIGHTS_EXTRACT = 'hanging-lights-v1';
/** How much higher a wire is fixed than the lamp that weighs it down. */
export const SAG_M = 0.35;
/** Each lamp as x and y (centimetres from the tile's corner) and its wire's height (decimetres over the street); each wire as x, y, height, the way it runs (degrees ccw from east), its length (centimetres), and 1 when it is level (a lamp at both ends). */
export interface LightTile { version: 1; lamps: [number, number, number][]; wires: [number, number, number, number, number, 0 | 1][] }
export interface LightItem { model: string; paint: CarPaint; lng: number; lat: number; yaw: number; scale: number; z: number }
export interface Lamp { x: number; y: number; z: number }
/** From a lamp to where the wire is fixed, or to the next lamp. */
export interface Wire { x: number; y: number; z: number; to: readonly [number, number]; level: boolean }

export function encodeLights(lamps: readonly Lamp[], wires: readonly Wire[]): Map<string, LightTile> {
  const out = new Map<string, LightTile>(), tile = (x: number, y: number) => { const key = tileKeyAt(x, y), o = tileOrigin(key); return { t: out.get(key) ?? out.set(key, { version: 1, lamps: [], wires: [] }).get(key)!, cx: Math.round((x - o[0]) * 100), cy: Math.round((y - o[1]) * 100) }; };
  for (const l of lamps) { const { t, cx, cy } = tile(l.x, l.y); t.lamps.push([cx, cy, Math.round(l.z * 10)]); }
  for (const w of wires) { const { t, cx, cy } = tile(w.x, w.y), dx = w.to[0] - w.x, dy = w.to[1] - w.y; t.wires.push([cx, cy, Math.round(w.z * 10), Math.round(Math.atan2(dy, dx) * 1800 / Math.PI) / 10, Math.round(Math.hypot(dx, dy) * 100), w.level ? 1 : 0]); }
  for (const t of out.values()) { t.lamps.sort((a, b) => a[0] - b[0] || a[1] - b[1]); t.wires.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[3] - b[3]); }
  return out;
}
/** A wire is drawn from the model of its length in whole metres, a few percent longer or shorter. */
export function decodeLights(key: string, tile: LightTile): LightItem[] {
  const [ox, oy] = tileOrigin(key), at = (x: number, y: number) => { const [lng, lat] = fromLocal(ox + x / 100, oy + y / 100); return { paint: 'black' as const, lng, lat }; };
  return [
    ...tile.lamps.map(([x, y, z]) => ({ model: 'lamp', ...at(x, y), yaw: 0, scale: 1, z: z / 10 })),
    ...tile.wires.map(([x, y, z, deg, cm, level]) => { const m = Math.max(1, Math.round(cm / 100)); return { model: `${level ? 'level' : 'wire'}-${m}`, ...at(x, y), yaw: deg * Math.PI / 180, scale: cm / 100 / m, z: z / 10 }; }),
  ];
}
