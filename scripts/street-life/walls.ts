// The game's own footprints near a place (building-tiles), as rings in local metres.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';

const TILES = 'public/data/extracts/amsterdam/building-tiles/14';
type P2 = [number, number];
const walls = new Map<string, P2[][]>();
export function wallsAt(lng: number, lat: number): P2[][] {
  const n = 2 ** 14, x = Math.floor((lng + 180) / 360 * n), y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n), key = `${x}/${y}`;
  let hit = walls.get(key);
  if (!hit) {
    const file = [`${TILES}/${key}.geojson.gz`, `${TILES}/${key}.geojson`].find(existsSync);
    if (!file) throw new Error(`no building tile ${key}`);
    const raw = readFileSync(file), fc = JSON.parse((raw[0] === 0x1f ? gunzipSync(raw) : raw).toString());
    hit = fc.features.flatMap((f: any) => f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((p: any) => p[0]) : []).map((r: P2[]) => r.map(p => toLocal(p[0], p[1]) as P2)) as P2[][];
    walls.set(key, hit);
  }
  return hit;
}
