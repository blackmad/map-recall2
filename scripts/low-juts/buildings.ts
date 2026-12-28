/** The small street-side juts of every building the game draws (src/canalRecall/lowJuts/outline.ts), in the national grid. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { lngLatToRd } from '../../src/canalRecall/rdCoordinates.ts';
import { routingWayRecords } from '../../src/canalRecall/routingWayParts.ts';
import { outlineJuts, type Jut, type Pt } from '../../src/canalRecall/lowJuts/outline.ts';

export const EXTRACT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam');
export const readGz = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
/** A street this near, ahead of the jut, sees it. */
const STREET_M = 30, CELL = 100;

type Way = { name: string; highway?: string; path: [number, number][]; paths?: [number, number][][] };
function streets(): Map<string, [Pt, Pt][]> {
  const out = new Map<string, [Pt, Pt][]>();
  for (const w of routingWayRecords(JSON.parse(fs.readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8')) as Way[])) {
    const pts = w.path.map(([lat, lng]) => lngLatToRd(lng, lat) as Pt);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      for (let x = Math.floor(Math.min(p[0], q[0]) / CELL); x <= Math.max(p[0], q[0]) / CELL; x++) for (let y = Math.floor(Math.min(p[1], q[1]) / CELL); y <= Math.max(p[1], q[1]) / CELL; y++) (out.get(`${x} ${y}`) ?? out.set(`${x} ${y}`, []).get(`${x} ${y}`)!).push([p, q]);
    }
  }
  return out;
}

/** Metres to the nearest street within 60 degrees of straight ahead, or Infinity. */
export function streetAhead(at: Pt, out: Pt, ways: Map<string, [Pt, Pt][]>): number {
  let best = Infinity;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [p, q] of ways.get(`${Math.floor(at[0] / CELL) + dx} ${Math.floor(at[1] / CELL) + dy}`) ?? []) {
    const ux = q[0] - p[0], uy = q[1] - p[1], len2 = ux * ux + uy * uy, t = len2 ? Math.max(0, Math.min(1, ((at[0] - p[0]) * ux + (at[1] - p[1]) * uy) / len2)) : 0;
    const x = p[0] + t * ux - at[0], y = p[1] + t * uy - at[1], d = Math.hypot(x, y);
    if (d < best && x * out[0] + y * out[1] >= d * 0.5) best = d;
  }
  return best <= STREET_M ? best : Infinity;
}

export interface FoundJut { id: string; polygon: number; heightM: number; tile: string; jut: Jut; streetM: number }

export function streetJuts(): FoundJut[] {
  const ways = streets(), out: FoundJut[] = [], base = path.join(EXTRACT, 'building-tiles/14'), seen = new Set<string>();
  for (const x of fs.readdirSync(base).sort()) for (const name of fs.readdirSync(path.join(base, x)).sort()) {
    if (!name.endsWith('.geojson.gz')) continue;
    for (const f of readGz(path.join(base, x, name)).features) {
      const p = f.properties, id = String(p.id);
      if (seen.has(id) || Number(p.minHeight) > 0 || !(Number(p.height) >= 4)) continue;
      seen.add(id);
      const polygons: number[][][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      polygons.forEach((rings, polygon) => {
        const ring = rings[0].slice(0, -1).map(q => lngLatToRd(q[0], q[1]) as Pt);
        for (const jut of outlineJuts(ring)) {
          const mid = jut.outline.reduce((s, q) => [s[0] + q[0] / jut.outline.length, s[1] + q[1] / jut.outline.length], [0, 0]) as unknown as Pt;
          const streetM = streetAhead(mid, jut.out, ways);
          if (Number.isFinite(streetM)) out.push({ id, polygon, heightM: Number(p.height), tile: `${x}/${name.split('.')[0]}`, jut, streetM });
        }
      });
    }
  }
  return out;
}
