/**
 * The pavement before every bike shop, from the city's map (src/canalRecall/bikeRoom.ts): a row per wall of 1.5 m or
 * more with pavement at its foot, into shop-templates.json `bikeRoom`.
 *   node --import tsx scripts/retail-ground/build-bike-room.ts [--write]
 * Re-run after build-templates.ts rewrites the extract, and after the roads-v1 cells or the building tiles change.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { bikeRoomOf, type BikeRoomRow } from '../../src/canalRecall/bikeRoom.ts';
import { decorateShopTemplate, setShopTemplates, type ShopTemplateExtract } from '../../src/canalRecall/shopfronts.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { decodeRoadCell, roadCellDir, type RoadCell, type RoadClass, type RoadsManifest } from '../../src/canalRecall/ownGround/roadCells.ts';

const ROOT = 'public/data/extracts/amsterdam', EXTRACT = path.join(ROOT, 'shop-templates.json'), WALL_MIN_M = 1.5;
type Vec2 = [number, number];
type Surface = { c: RoadClass; rings: Vec2[][]; bb: [number, number, number, number] };
const read = (f: string) => { const b = fs.readFileSync(f); return JSON.parse((b[0] === 0x1f ? zlib.gunzipSync(b) : b).toString()); };
const text = fs.readFileSync(EXTRACT, 'utf8'), shops = JSON.parse(text) as { bikeRoom?: Record<string, BikeRoomRow[]> };
// The shops as the game draws them: a trade read later (refine, units) makes a bike shop of a row with another template.
setShopTemplates(shops as unknown as ShopTemplateExtract);
const isBikeShop = (p: Record<string, unknown>) => (p.shopTemplate as unknown[] | undefined)?.[0] === 'bike' || ((p.shopUnits as unknown[][] | undefined) ?? []).some(u => u[0] === 'bike');

const rings = new Map<string, Vec2[]>(), tiles = path.join(ROOT, 'building-tiles/14');
for (const x of fs.readdirSync(tiles).filter(n => /^\d+$/.test(n))) for (const f of fs.readdirSync(path.join(tiles, x)).filter(n => n.includes('.geojson'))) {
  for (const ft of read(path.join(tiles, x, f)).features) {
    const id = String(ft.properties.id);
    if (rings.has(id) || Number(ft.properties.minHeight ?? 0) > 2 || !isBikeShop(decorateShopTemplate(ft).properties)) continue;
    const r = (ft.geometry.type === 'Polygon' ? ft.geometry.coordinates[0] : ft.geometry.coordinates[0][0]) as Vec2[];
    rings.set(id, r.map(p => toLocal(p[0], p[1]) as Vec2));
  }
}
const dir = path.join(ROOT, 'roads-v1', roadCellDir(read(path.join(ROOT, 'roads-v1/cells.json')) as RoadsManifest));
const cells = new Map<string, Surface[]>(), inRings = (rs: Vec2[][], x: number, y: number) => {
  let inside = false;
  for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
  return inside;
};
const boxOf = (ps: Vec2[]): Surface['bb'] => ps.reduce<Surface['bb']>((m, p) => [Math.min(m[0], p[0]), Math.min(m[1], p[1]), Math.max(m[2], p[0]), Math.max(m[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
const cellM = (read(path.join(ROOT, 'own-ground-osm-v1/cells.json')) as { cellSizeM: number }).cellSizeM;
function near(bb: Surface['bb']): Surface[] {
  const out: Surface[] = [];
  // A polygon is filed under the cell of its inner point, so the neighbours are read too.
  for (let cx = Math.floor(bb[0] / cellM) - 1; cx <= Math.floor(bb[2] / cellM) + 1; cx++) for (let cy = Math.floor(bb[1] / cellM) - 1; cy <= Math.floor(bb[3] / cellM) + 1; cy++) {
    const key = `${cx}_${cy}`, f = path.join(dir, `${key}.json.gz`);
    if (!cells.has(key)) cells.set(key, fs.existsSync(f) ? decodeRoadCell(read(f) as RoadCell).surfaces.filter(s => s.h === 0).map(s => ({ c: s.c, rings: s.rings as Vec2[][], bb: boxOf(s.rings[0] as Vec2[]) })) : []);
    for (const s of cells.get(key)!) if (s.bb[0] < bb[2] && s.bb[2] > bb[0] && s.bb[1] < bb[3] && s.bb[3] > bb[1]) out.push(s);
  }
  return out;
}
const rows: Record<string, BikeRoomRow[]> = {};
for (const [id, ring] of [...rings].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const b = boxOf(ring), round = near([b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8]);
  const classAt = (x: number, y: number): RoadClass | null => round.find(s => x >= s.bb[0] && x <= s.bb[2] && y >= s.bb[1] && y <= s.bb[3] && inRings(s.rings, x, y))?.c ?? null;
  const area = ring.reduce((t, a, i) => { const c = ring[(i + 1) % ring.length]; return t + a[0] * c[1] - c[0] * a[1]; }, 0), side = area > 0 ? 1 : -1, out: BikeRoomRow[] = [];
  for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], c = ring[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < WALL_MIN_M) continue;
    const m = bikeRoomOf({ x0: a[0], y0: a[1], x1: c[0], y1: c[1], nx: ((c[1] - a[1]) / L) * side, ny: (-(c[0] - a[0]) / L) * side }, classAt);
    if (m === null) continue;
    const [lng, lat] = fromLocal((a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
    out.push([+lng.toFixed(6), +lat.toFixed(6), m]);
  }
  if (out.length) rows[id] = out;
}
console.log(`${rings.size} buildings with a bike shop, ${Object.keys(rows).length} with a measured pavement`);
if (process.argv.includes('--write')) {
  shops.bikeRoom = rows;
  fs.writeFileSync(EXTRACT, JSON.stringify(shops) + (text.endsWith('\n') ? '\n' : ''));
}
