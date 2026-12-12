/**
 * Lane E (wall surfaces, 2026-12-11): the measured finish of each post-war run, from its members' own measurements.
 *
 *   node --import tsx scripts/look/postwar-run-finish.ts [--write] [--tiles=x/y,...]
 *
 * A post-war block is one design, so one measured member decides its run (the integrator's ruling). For every z14 tile's
 * styled rows (the game chain, as house:preview loads them), the dated post-1945 pands stamped with a wall run
 * (`wallRun`, scripts/look/build-wall-rows.ts) are grouped by run; each member's own measured wall
 * (contemporaryFamily.ts ownContemporaryWall: the T0 per-pand modern walls, then the 2005+ panorama samples) votes paint
 * or brick. The run's finish is the majority (a tie is brick, the city's majority, and is counted); its colour the Lab
 * median of the winning readings. `--write` stages src/canalRecall/look/postwar-run-finish.json (`{ seed: "p|b" + hex }`).
 * Also printed: how many runs disagree, and the buurt-mix pools on each side of a half painted share (the fallback tier).
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { ownContemporaryWall } from '../../src/canalRecall/contemporaryFamily.ts';
import { buurtProfileAt } from '../../src/canalRecall/buurtProfiles/data.ts';
import { isPaintedHex } from '../../src/canalRecall/buurtProfiles/profiles.ts';
import { rgbToLab, labToRgb } from '../../src/canalRecall/look/brickTone.ts';
import { hexOf, rgbOf } from '../../src/canalRecall/look/wallFamilies.ts';

const argv = process.argv.slice(2), opt = (k: string) => argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ROOT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/building-tiles/14');
const OUT = path.resolve(import.meta.dirname, '../../src/canalRecall/look/postwar-run-finish.json');
const tiles = opt('tiles') ? opt('tiles')!.split(',') : fs.readdirSync(ROOT).flatMap(x => fs.readdirSync(path.join(ROOT, x)).map(f => `${x}/${f.split('.')[0]}`)).sort();
const session = new PreviewSession('photo');

const runs = new Map<string, { members: number; reads: string[] }>();
const pools = new Map<string, { share: number; pands: number }>();
let post = 0, stamped = 0;
const paintedShare = (walls: readonly (readonly [string, number])[]) => { const t = walls.reduce((s, [, w]) => s + w, 0); return t > 0 ? walls.reduce((s, [h, w]) => s + (isPaintedHex(h) || rgbToLab(rgbOf(h))[0] >= 78 ? w : 0), 0) / t : 0; };
for (const tile of tiles) {
  let rows; try { rows = await session.rows(tile); } catch { continue; }
  for (const r of rows) {
    const p = r.styled.properties as Record<string, unknown>, y = Number(p.constructionYear);
    if (p.constructionYear === null || p.constructionYear === undefined || !(y >= 1945)) continue;
    post++;
    const g = r.styled.geometry, at = (g.type === 'Polygon' ? g.coordinates[0][0] : g.type === 'MultiPolygon' ? g.coordinates[0][0][0] : null) as number[] | null;
    const prof = at ? buurtProfileAt(at[0], at[1]) : null, walls = prof?.eras.modern?.walls;
    if (walls?.length) { const k = prof!.code; const e = pools.get(k) ?? { share: paintedShare(walls), pands: 0 }; e.pands++; pools.set(k, e); }
    if (typeof p.wallRun !== 'string' || !p.wallRun) continue;
    stamped++;
    const e = runs.get(p.wallRun) ?? { members: 0, reads: [] };
    e.members++;
    const own = ownContemporaryWall(String(p.id));
    if (own) e.reads.push(own);
    runs.set(p.wallRun, e);
  }
}
const median = (hexes: string[]) => { const labs = hexes.map(h => rgbToLab(rgbOf(h))); const m = (k: number) => { const v = labs.map(l => l[k]).sort((a, b) => a - b), n = v.length; return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; }; return hexOf(labToRgb([m(0), m(1), m(2)]).map(v => Math.max(0, Math.min(255, v)))); };
const table: Record<string, string> = {};
let measuredRuns = 0, disagree = 0, ties = 0, paintRuns = 0, pandsInMeasured = 0, pandsPaint = 0;
for (const [seed, e] of [...runs].sort(([a], [b]) => a.localeCompare(b))) {
  if (!e.reads.length) continue;
  measuredRuns++; pandsInMeasured += e.members;
  const paint = e.reads.filter(c => c[0] === 'p'), brick = e.reads.filter(c => c[0] !== 'p');
  if (paint.length && brick.length) disagree++;
  if (paint.length === brick.length) ties++;
  const painted = paint.length > brick.length, win = painted ? paint : brick;
  if (painted) { paintRuns++; pandsPaint += e.members; }
  table[seed] = (painted ? 'p' : 'b') + median(win.map(c => `#${c.slice(1)}`)).slice(1);
}
console.log(`post-1945 pands ${post}, in a run ${stamped}; runs ${runs.size}, with a measured member ${measuredRuns} (${pandsInMeasured} pands)`);
console.log(`measured runs: paint ${paintRuns} (${pandsPaint} pands), brick ${measuredRuns - paintRuns}; members disagree in ${disagree}, ties (drawn brick) ${ties}`);
const poolList = [...pools.values()], over = poolList.filter(p => p.share > 0.5);
console.log(`buurt-mix pools (modern era walls): ${poolList.length}; painted share over half: ${over.length} (${over.reduce((s, p) => s + p.pands, 0)} post-war pands), brick majority: ${poolList.length - over.length} (${poolList.filter(p => p.share <= 0.5).reduce((s, p) => s + p.pands, 0)} pands)`);
if (argv.includes('--write')) { fs.writeFileSync(OUT, JSON.stringify(table) + '\n'); console.log(`wrote ${Object.keys(table).length} runs -> ${path.relative(process.cwd(), OUT)}`); }
