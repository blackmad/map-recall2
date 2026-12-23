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
export interface StandingItem<M extends string> { model: M; paint: CarPaint; lng: number; lat: number; yaw: number }
export type BinItem = StandingItem<BinId>;
export interface Placed<M extends string> { model: M; x: number; y: number; /** Radians ccw from east. */ faces: number }
export type PlacedBin = Placed<BinId>;

/** Things that stand on the street, each of one of the models `ids`, as tiles. */
export function encodeStanding<M extends string>(ids: readonly M[], bins: readonly Placed<M>[]): Map<string, BinTile> {
  const out = new Map<string, BinTile>();
  for (const b of bins) { const key = tileKeyAt(b.x, b.y), [ox, oy] = tileOrigin(key), t = out.get(key) ?? out.set(key, { version: 1, bins: [] }).get(key)!; t.bins.push([ids.indexOf(b.model), Math.round((b.x - ox) * 100), Math.round((b.y - oy) * 100), ((Math.round(b.faces * 180 / Math.PI) % 360) + 360) % 360]); }
  for (const t of out.values()) t.bins.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  return out;
}
export function decodeStanding<M extends string>(ids: readonly M[], key: string, tile: BinTile): StandingItem<M>[] {
  const [ox, oy] = tileOrigin(key);
  return tile.bins.map(([m, x, y, deg]) => { const [lng, lat] = fromLocal(ox + x / 100, oy + y / 100); return { model: ids[m], paint: 'black', lng, lat, yaw: (deg - 90) * Math.PI / 180 }; });
}
export const encodeBins = (bins: readonly PlacedBin[]): Map<string, BinTile> => encodeStanding(BIN_IDS, bins);
export const decodeBins = (key: string, tile: BinTile): BinItem[] => decodeStanding(BIN_IDS, key, tile);
