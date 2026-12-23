/**
 * Waste bins where the street panoramas show them, of the make the city's register gives (lane street-realism, 2026-12-23).
 * Built by scripts/street-life/build-street-bins.ts. Pure: no IO, no three.js.
 */
import { tileKeyAt, tileOrigin, type CarPaint } from '../parkedCars/extract.js';
import { fromLocal } from '../terraces/extract.js';
import { BIN_IDS, type BinId } from './binModels.js';

export const STREET_BINS_EXTRACT = 'street-bins-v1';
/** Each bin as model, x and y (centimetres from the tile's corner), and the way its mouth looks (degrees ccw from east). */
export interface BinTile { version: 1; bins: [number, number, number, number][] }
export interface BinItem { model: BinId; paint: CarPaint; lng: number; lat: number; yaw: number }
export interface PlacedBin { model: BinId; x: number; y: number; /** Radians ccw from east. */ faces: number }

export function encodeBins(bins: readonly PlacedBin[]): Map<string, BinTile> {
  const out = new Map<string, BinTile>();
  for (const b of bins) { const key = tileKeyAt(b.x, b.y), [ox, oy] = tileOrigin(key), t = out.get(key) ?? out.set(key, { version: 1, bins: [] }).get(key)!; t.bins.push([BIN_IDS.indexOf(b.model), Math.round((b.x - ox) * 100), Math.round((b.y - oy) * 100), ((Math.round(b.faces * 180 / Math.PI) % 360) + 360) % 360]); }
  for (const t of out.values()) t.bins.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  return out;
}
export function decodeBins(key: string, tile: BinTile): BinItem[] {
  const [ox, oy] = tileOrigin(key);
  return tile.bins.map(([m, x, y, deg]) => { const [lng, lat] = fromLocal(ox + x / 100, oy + y / 100); return { model: BIN_IDS[m], paint: 'black', lng, lat, yaw: (deg - 90) * Math.PI / 180 }; });
}
