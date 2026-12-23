// The waste bins of the city's register at the place the street panoramas show them, as the game's extract street-bins-v1
// (lane street-realism, 2026-12-23). After read-bins.ts and bin-model.py:
//
//   npx tsx scripts/street-life/build-street-bins.ts bins.csv [--out dir] [--list]
//
// A bin no photo shows is left out: it is gone, moved, or stands where no camera passes. Which way the mouth looks is a guess
// (towards the nearest road, as on most photos).
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { binOf } from '../../src/canalRecall/streetBins/binModels.ts';
import { crossSights, type Strip } from '../../src/canalRecall/streetBins/crossSights.ts';
import { encodeBins, type PlacedBin } from '../../src/canalRecall/streetBins/extract.ts';
import { stepOut } from '../../src/canalRecall/streetPosts/stepOut.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { binRecords } from './binRecords.ts';

type P2 = readonly [number, number];
const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/street-bins-v1';
const READ = 'artifacts/street-life/bins', ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL = 1000;
/** Percent: with two photos that cross, with one. */
const SURE_TWO = 50, SURE_ONE = 66, STEP_BACK_M = 1, CLEAR_M = 0.35, APART_M = 0.7;
const records = binRecords(readFileSync(process.argv[2], 'utf8')), strips = new Map<number, Strip[]>();
for (const f of readdirSync(READ).filter(n => /^\d+\.json$/.test(n))) {
  const list = JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as [number, number, number, number][], file = `${READ}/${f.replace('.json', '.sure.json')}`; if (!existsSync(file)) continue;
  const { at, sure } = JSON.parse(readFileSync(file, 'utf8')) as { at: number[]; sure: number[][] };
  list.forEach(([r, x, y], i) => { const s = { cam: [x, y] as P2, at, sure: sure[i] }, l = strips.get(r); if (l) l.push(s); else strips.set(r, [s]); });
}
const roads = new Map<string, { rings: P2[][]; box: number[] }[]>();
function riddenIn(key: string): { rings: P2[][]; box: number[] }[] {
  let l = roads.get(key); if (l) return l;
  const f = `${ROADS}/${key}.json.gz`;
  l = (existsSync(f) ? decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString())).surfaces : []).filter(s => s?.rings[0]?.length && (s.c === 'carriage' || s.c === 'cycle')).map(s => { const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]); return { rings: s.rings as unknown as P2[][], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  roads.set(key, l); return l;
}
const REACH = 12;
const near = (x: number, y: number) => [...new Set([-REACH, REACH].flatMap(u => [-REACH, REACH].map(v => `${Math.floor((x + u) / CELL)}_${Math.floor((y + v) / CELL)}`)))].flatMap(riddenIn).filter(({ box: b }) => x > b[0] - REACH && x < b[2] + REACH && y > b[1] - REACH && y < b[3] + REACH).map(r => r.rings);
/** The way to the nearest edge of a road, radians ccw from east; east when there is none within REACH. */
function toRoad(p: P2, ridden: P2[][][]): number {
  let best = REACH, a = 0;
  for (const r of ridden) for (const g of r) for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const ex = g[i][0] - g[j][0], ey = g[i][1] - g[j][1], l = ex * ex + ey * ey; if (l < 1e-6) continue; const t = Math.max(0, Math.min(1, ((p[0] - g[j][0]) * ex + (p[1] - g[j][1]) * ey) / l)), dx = g[j][0] + ex * t - p[0], dy = g[j][1] + ey * t - p[1], m = Math.hypot(dx, dy); if (m < best && m > 0.01) { best = m; a = Math.atan2(dy, dx); } }
  return a;
}
const count = { register: records.length, otherMake: 0, noPhoto: 0, notSeen: 0, inTheWay: 0, twice: 0, kept: 0, byTwo: 0, moved: 0 }, kept: PlacedBin[] = [], list: unknown[] = [];
records.forEach(({ rd, make }, r) => {
  const model = binOf(make); if (!model) { count.otherMake++; return; }
  const hit = crossSights(rd, strips.get(r) ?? []); if (!hit) { count.noPhoto++; return; }
  if (hit.sure < (hit.photos === 2 ? SURE_TWO : SURE_ONE)) { count.notSeen++; return; }
  const g = rdToLngLat(hit.at[0], hit.at[1]), here = toLocal(g[0], g[1]) as P2, ridden = near(here[0], here[1]), at = stepOut(here, ridden, STEP_BACK_M, CLEAR_M);
  if (!at) { count.inTheWay++; return; }
  if (kept.some(k => Math.hypot(k.x - at[0], k.y - at[1]) < APART_M)) { count.twice++; return; }
  count.kept++; if (hit.photos === 2) count.byTwo++; if (Math.hypot(hit.at[0] - rd[0], hit.at[1] - rd[1]) > 0.5) count.moved++;
  kept.push({ model, x: at[0], y: at[1], faces: toRoad(at, ridden) }); list.push([g[0], g[1], `${hit.sure.toFixed(0)}/${hit.photos}`]);
});
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
const tiles = encodeBins(kept); let bytes = 0;
for (const [k, t] of tiles) { const s = JSON.stringify(t); bytes += s.length; writeFileSync(`${OUT}/${k}.json`, s); }
writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), attribution: 'Afvalbakken: Gemeente Amsterdam; places read from panorama images © Gemeente Amsterdam' })}\n`);
if (process.argv.includes('--list')) writeFileSync('artifacts/street-life/bins-list.json', JSON.stringify(list));
console.log(count, { tiles: tiles.size, KB: Math.round(bytes / 1024) });
