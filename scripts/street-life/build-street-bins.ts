// The waste bins of the city's register at the place the street panoramas show them, as the game's extract street-bins-v1
// (lane street-realism, 2026-12-23). After read-bins.ts and bin-model.py:
//
//   npx tsx scripts/street-life/build-street-bins.ts bins.csv [--out dir] [--list]
//
// A bin no photo shows is left out: it is gone, moved, or stands where no camera passes. Which way the mouth looks is a guess
// (towards the nearest road, as on most photos).
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { binOf } from '../../src/canalRecall/streetBins/binModels.ts';
import { crossSights, type Strip } from '../../src/canalRecall/streetBins/crossSights.ts';
import { encodeBins, type PlacedBin } from '../../src/canalRecall/streetBins/extract.ts';
import { stepOut } from '../../src/canalRecall/streetPosts/stepOut.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { binRecords } from './binRecords.ts';
import { riddenNear, toRoad, type P2 } from './riddenGround.ts';

const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/street-bins-v1';
const READ = 'artifacts/street-life/bins';
/** Percent: with two photos that cross, with one. */
const SURE_TWO = 50, SURE_ONE = 66, STEP_BACK_M = 1, CLEAR_M = 0.35, APART_M = 0.7;
const records = binRecords(readFileSync(process.argv[2], 'utf8')), strips = new Map<number, Strip[]>();
for (const f of readdirSync(READ).filter(n => /^\d+\.json$/.test(n))) {
  const list = JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as [number, number, number, number][], file = `${READ}/${f.replace('.json', '.sure.json')}`; if (!existsSync(file)) continue;
  const { at, sure } = JSON.parse(readFileSync(file, 'utf8')) as { at: number[]; sure: number[][] };
  list.forEach(([r, x, y], i) => { const s = { cam: [x, y] as P2, at, sure: sure[i] }, l = strips.get(r); if (l) l.push(s); else strips.set(r, [s]); });
}
const REACH = 12;
const count = { register: records.length, otherMake: 0, noPhoto: 0, notSeen: 0, inTheWay: 0, twice: 0, kept: 0, byTwo: 0, moved: 0 }, kept: PlacedBin[] = [], list: unknown[] = [];
records.forEach(({ rd, make }, r) => {
  const model = binOf(make); if (!model) { count.otherMake++; return; }
  const hit = crossSights(rd, strips.get(r) ?? []); if (!hit) { count.noPhoto++; return; }
  if (hit.sure < (hit.photos === 2 ? SURE_TWO : SURE_ONE)) { count.notSeen++; return; }
  const g = rdToLngLat(hit.at[0], hit.at[1]), here = toLocal(g[0], g[1]) as P2, ridden = riddenNear(here[0], here[1], REACH), at = stepOut(here, ridden, STEP_BACK_M, CLEAR_M);
  if (!at) { count.inTheWay++; return; }
  if (kept.some(k => Math.hypot(k.x - at[0], k.y - at[1]) < APART_M)) { count.twice++; return; }
  count.kept++; if (hit.photos === 2) count.byTwo++; if (Math.hypot(hit.at[0] - rd[0], hit.at[1] - rd[1]) > 0.5) count.moved++;
  kept.push({ model, x: at[0], y: at[1], faces: toRoad(at, ridden, REACH)?.angle ?? 0 }); list.push([g[0], g[1], `${hit.sure.toFixed(0)}/${hit.photos}`]);
});
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
const tiles = encodeBins(kept); let bytes = 0;
for (const [k, t] of tiles) { const s = JSON.stringify(t); bytes += s.length; writeFileSync(`${OUT}/${k}.json`, s); }
writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), attribution: 'Afvalbakken: Gemeente Amsterdam; places read from panorama images © Gemeente Amsterdam' })}\n`);
if (process.argv.includes('--list')) writeFileSync('artifacts/street-life/bins-list.json', JSON.stringify(list));
console.log(count, { tiles: tiles.size, KB: Math.round(bytes / 1024) });
