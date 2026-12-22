/**
 * Give the houses that carry a neighbour's outline their own (src/canalRecall/mergedOutline.ts), in the published city
 * tiles, both copies: building-tiles (drawn) and bag-tiles (facts). The builder no longer makes them; this repairs the
 * tiles without a full rebuild. Idempotent. Height, eaves and year were measured per house and stay.
 *
 * A house is changed when its outline gains ground over the register's (gainsGround) and the ground it gives up belongs
 * to other registered houses that are in the tiles, by at least MIN_CLAIMED. What fails that is listed and left alone:
 * there the register may simply be newer than the outline, and cutting would leave a hole.
 *
 * Reads the register from .cache/bag-wfs (survey-bag-gaps.ts fills it). World cells need `world:compile` afterwards.
 * Usage: node --max-old-space-size=8192 --import tsx scripts/fix-merged-outlines.ts [--write] [--report=out.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PAND_PREFIX, STANDING_STATUSES } from '../src/canalRecall/bagGaps';
import { asGeometry, polygonsOf, type FootprintGeometry, type PolygonRings } from '../src/canalRecall/buildingGeometry';
import { pointInRing, ringBounds, type LngLat } from '../src/canalRecall/landmarks/osmUnderModels';
import { gainsGround, netAreaM2 } from '../src/canalRecall/mergedOutline';

const ROOT = path.resolve(import.meta.dirname, '..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam'), WFS = path.join(ROOT, '.cache/bag-wfs');
const MIN_CLAIMED = 0.6, CELL = 0.001, GRID = 40;
const write = process.argv.includes('--write'), report = process.argv.find(a => a.startsWith('--report='))?.slice(9);
type Tile = { features: { properties: { id?: string }; geometry: FootprintGeometry }[] };
const gunzip = <T>(file: string): T => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()) as T;
const inside = (p: LngLat, polygons: readonly PolygonRings[]): boolean => polygons.some(([outer, ...holes]) => pointInRing(p, outer) && !holes.some(h => pointInRing(p, h)));

const tileFiles = (dir: string): string[] => (JSON.parse(fs.readFileSync(path.join(EXTRACT, dir, 'index-z14.json'), 'utf8')) as { tileList: string[] }).tileList.map(k => path.join(EXTRACT, dir, `${k}.geojson.gz`)).filter(f => fs.existsSync(f));
const inTiles = new Set<string>();
for (const f of tileFiles('building-tiles')) for (const b of gunzip<Tile>(f).features) if (b.properties.id?.startsWith(PAND_PREFIX)) inTiles.add(b.properties.id.slice(PAND_PREFIX.length));

type Wfs = { properties: { identificatie: string; status: string }; geometry: FootprintGeometry };
const register = new Map<string, FootprintGeometry>(), grid = new Map<string, string[]>();
const cells = (g: FootprintGeometry): Set<string> => {
  const out = new Set<string>();
  for (const [outer] of polygonsOf(g)) { const b = ringBounds(outer); for (let x = Math.floor(b.w / CELL); x <= Math.floor(b.e / CELL); x++) for (let y = Math.floor(b.s / CELL); y <= Math.floor(b.n / CELL); y++) out.add(`${x},${y}`); }
  return out;
};
for (const file of fs.readdirSync(WFS).filter(f => /^16-\d+-\d+\.json\.gz$/.test(f))) for (const f of gunzip<Wfs[]>(path.join(WFS, file))) {
  const id = f.properties.identificatie;
  if (register.has(id) || !STANDING_STATUSES.has(f.properties.status)) continue;
  register.set(id, f.geometry);
  if (inTiles.has(id)) for (const k of cells(f.geometry)) { const list = grid.get(k); if (list) list.push(id); else grid.set(k, [id]); }
}

/** Of the ground an outline takes beyond its own house, the share that stands under other registered houses. */
function claimed(id: string, outline: FootprintGeometry, own: FootprintGeometry): number {
  const others = [...new Set([...cells(outline)].flatMap(k => grid.get(k) ?? []))].filter(o => o !== id).map(o => polygonsOf(register.get(o)!));
  const drawn = polygonsOf(outline), mine = polygonsOf(own), b = drawn.map(p => ringBounds(p[0]));
  const w = Math.min(...b.map(q => q.w)), e = Math.max(...b.map(q => q.e)), s = Math.min(...b.map(q => q.s)), n = Math.max(...b.map(q => q.n));
  let extra = 0, theirs = 0;
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
    const p: LngLat = [w + (e - w) * (i + 0.5) / GRID, s + (n - s) * (j + 0.5) / GRID];
    if (!inside(p, drawn) || inside(p, mine)) continue;
    extra++; if (others.some(o => inside(p, o))) theirs++;
  }
  return extra ? theirs / extra : 0;
}

const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const rounded = (g: FootprintGeometry): FootprintGeometry => asGeometry(polygonsOf(g).map(p => p.map(r => r.map(([x, y]) => [r6(x), r6(y)] as [number, number]))));
const verdicts = new Map<string, number>(), rows: { id: string; from: number; to: number; claimed: number; changed: boolean; at: readonly number[] }[] = [];
for (const dir of ['building-tiles', 'bag-tiles']) {
  let changed = 0, tiles = 0;
  for (const file of tileFiles(dir)) {
    const tile = gunzip<Tile>(file); let here = 0;
    for (const f of tile.features) {
      const id = f.properties.id?.startsWith(PAND_PREFIX) ? f.properties.id.slice(PAND_PREFIX.length) : undefined, own = id ? register.get(id) : undefined;
      if (!id || !own || !gainsGround(f.geometry, own)) continue;
      if (!verdicts.has(id)) {
        verdicts.set(id, claimed(id, f.geometry, own));
        rows.push({ id, from: Math.round(netAreaM2(polygonsOf(f.geometry))), to: Math.round(netAreaM2(polygonsOf(own))), claimed: +verdicts.get(id)!.toFixed(2), changed: verdicts.get(id)! >= MIN_CLAIMED, at: polygonsOf(own)[0][0][0] });
      }
      if (verdicts.get(id)! < MIN_CLAIMED) continue;
      f.geometry = rounded(own); here++;
    }
    if (!here) continue;
    changed += here; tiles++;
    if (write) fs.writeFileSync(file, zlib.gzipSync(`${JSON.stringify(tile)}\n`));
  }
  if (write && changed) {
    const at = path.join(EXTRACT, dir, 'index-z14.json'), index = JSON.parse(fs.readFileSync(at, 'utf8')) as { totalBytes?: number; totalGzipBytes?: number };
    if (index.totalBytes !== undefined) {
      const files = tileFiles(dir).map(f => fs.readFileSync(f));
      index.totalGzipBytes = files.reduce((a, b) => a + b.length, 0); index.totalBytes = files.reduce((a, b) => a + zlib.gunzipSync(b).length, 0);
      fs.writeFileSync(at, `${JSON.stringify(index, null, 2)}\n`);
    }
  }
  console.log(`${dir}: ${changed} outlines in ${tiles} tiles${write ? ' written' : ' would change (dry run)'}`);
}
rows.sort((a, b) => b.from - b.to - (a.from - a.to));
console.log(`${rows.length} houses with more ground than the register gives them: ${rows.filter(r => r.changed).length} repaired, ${rows.filter(r => !r.changed).length} left alone (less than ${MIN_CLAIMED * 100} % of the extra ground is another registered house in the tiles)`);
if (report) fs.writeFileSync(report, JSON.stringify(rows, null, 1));
