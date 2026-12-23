// The plants of front-masks (read-fronts.ts) as the game's extract, front-leaves-v1 (lane street-realism, 2026-12-23):
//
//   npx tsx scripts/street-life/front-doors.ts --masks && npx tsx scripts/street-life/build-front-leaves.ts [--out dir] [--list]
//
// Kept: what plant-model.py is sure enough is a plant. Left out besides: what only hangs in the air under a street tree,
// moss at the foot of a wall, and what a plant read by eye already stands for. A plant in front of a door the game
// draws moves beside it, and what still covers the door goes.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeGreens, type GreenTile } from '../../src/canalRecall/frontGreens/extract.ts';
import { CELL_M } from '../../src/canalRecall/frontGreens/frontMask.ts';
import { encodeFronts, grounded, leafTone, tuftsOf, type Tuft } from '../../src/canalRecall/frontGreens/leaves.ts';
import { GREEN_SHADE } from '../../src/canalRecall/frontGreens/models.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import type { FrontMasks } from './read-fronts.ts';

type P2 = readonly [number, number];
const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/front-leaves-v1';
const READ = 'artifacts/street-life/front-masks', PLANTS = 'artifacts/street-life/front-plants', GREENS = 'public/data/extracts/amsterdam/front-greens-v1', TREES = 'public/data/extracts/amsterdam/municipal-trees';
/** How sure the picture model must be, percent: of the plant as a whole, and of each square of it. */
const SURE = 30, SURE_CELL = 12;
const TREE_M = 6, CROWN_M = 2.25, DOOR_TOP_M = 2.25, SHIFT_M = 1.5;

/** Things near a place, binned. */
class Near<T extends { at: P2 }> {
  private readonly bins = new Map<string, T[]>();
  constructor(items: readonly T[], private readonly size = 10) { for (const i of items) { const k = `${Math.floor(i.at[0] / size)},${Math.floor(i.at[1] / size)}`, l = this.bins.get(k); if (l) l.push(i); else this.bins.set(k, [i]); } }
  *round(x: number, y: number, m: number): Generator<T> {
    const s = this.size;
    for (let u = Math.floor((x - m) / s); u <= Math.floor((x + m) / s); u++) for (let v = Math.floor((y - m) / s); v <= Math.floor((y + m) / s); v++) for (const i of this.bins.get(`${u},${v}`) ?? []) if (Math.hypot(i.at[0] - x, i.at[1] - y) <= m) yield i;
  }
}
const json = (f: string) => { const b = readFileSync(f); return JSON.parse((b[0] === 0x1f ? gunzipSync(b) : b).toString()); };
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const trees = new Near(files(`${TREES}/tiles`).flatMap(f => (json(f).trees as { lng: number; lat: number }[]).map(t => ({ at: toLocal(t.lng, t.lat) as P2 }))));
const doors = new Near(files('artifacts/street-life/front-doors-city').flatMap(f => json(f).doors as [number, number, number][]).map(d => ({ at: toLocal(d[0], d[1]) as P2, hw: d[2] })));
const byEye = new Near(readdirSync(GREENS).filter(f => f !== 'index.json').flatMap(f => decodeGreens(f.slice(0, -5), json(`${GREENS}/${f}`) as GreenTile)).filter(g => !/^(bench|picnic|bistro|scooter)$/.test(g.model)).map(g => ({ at: toLocal(g.lng, g.lat) as P2, half: (g.model === 'climber' ? 2.5 : GREEN_SHADE[g.model][0] / 2) * g.scale + 0.4 })));

const count = { plants: 0, notPlant: 0, crown: 0, moss: 0, byEye: 0, moved: 0, atDoor: 0, kept: 0 }, fronts: { a: P2; b: P2; tufts: Tuft[] }[] = [], LIST = process.argv.includes('--list'), list: unknown[] = [];
for (const f of readdirSync(READ).filter(n => n.endsWith('.json') && existsSync(`${PLANTS}/${n}`)).sort()) {
  const sure = json(`${PLANTS}/${f}`) as [number[], [number, number][]][][];
  for (const [i, { a, b, plants }] of (json(`${READ}/${f}`) as FrontMasks).fronts.entries()) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], columns = Math.floor(l / CELL_M), tufts: Tuft[] = [], mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const along = (p: P2) => (p[0] - a[0]) * dir[0] + (p[1] - a[1]) * dir[1], off = (p: P2) => Math.abs((p[0] - a[0]) * dir[1] - (p[1] - a[1]) * dir[0]);
    const mine = [...doors.round(mid[0], mid[1], l / 2 + 2)].filter(d => off(d.at) < 1.2).map(d => [along(d.at) - d.hw - 0.1, along(d.at) + d.hw + 0.1]), eye = [...byEye.round(mid[0], mid[1], l / 2 + 3)].filter(d => off(d.at) < 1.6).map(d => [along(d.at) - d.half, along(d.at) + d.half]);
    const tall = [...trees.round(mid[0], mid[1], l / 2 + TREE_M)].filter(t => off(t.at) < TREE_M).map(t => along(t.at));
    for (const [j, plant] of plants.entries()) {
      count.plants++;
      let cells = plant.map(([u, z, r, g, bl], k) => ({ u, z, r, g, bl, sure: sure[i][j][0][k] }));
      if (cells.reduce((t, c) => t + c.sure, 0) / cells.length < SURE) { count.notPlant++; continue; }
      cells = cells.filter(c => c.sure >= SURE_CELL);
      const foots = new Map<number, (typeof cells)[number]>(); for (const c of cells) if (c.z < (foots.get(c.u)?.z ?? 99)) foots.set(c.u, c);
      for (const [u, z] of sure[i][j][1]) { const above = foots.get(u); if (above && z < above.z) cells.push({ ...above, z }); }
      cells = cells.filter(c => (c.z + 1) * CELL_M <= CROWN_M || !tall.some(t => Math.abs(t - (c.u + 0.5) * CELL_M) < TREE_M));
      const foot = Math.min(...cells.map(c => c.z)) * CELL_M, top = (Math.max(...cells.map(c => c.z)) + 1) * CELL_M;
      if (cells.length < 3 || (foot > 1.75 && tall.length)) { count.crown++; continue; }
      if (top <= CELL_M) { count.moss++; continue; }
      cells = cells.filter(c => !eye.some(([p, q]) => (c.u + 0.5) * CELL_M > p && (c.u + 0.5) * CELL_M < q));
      if (cells.length < 3) { count.byEye++; continue; }
      const covers = (s: number) => cells.filter(c => c.z * CELL_M < DOOR_TOP_M && mine.some(([p, q]) => (c.u + 0.5) * CELL_M + s > p && (c.u + 0.5) * CELL_M + s < q)), u0 = Math.min(...cells.map(c => c.u)), u1 = Math.max(...cells.map(c => c.u));
      let shift = 0, least = covers(0).length;
      for (let s = 1; s * CELL_M <= SHIFT_M && least; s++) for (const m of [s, -s]) if (u0 + m >= 0 && u1 + m < columns) { const n = covers(m * CELL_M).length; if (n < least) { least = n; shift = m; } }
      if (shift) count.moved++;
      const gone = new Set(covers(shift * CELL_M)); cells = grounded(cells.filter(c => !gone.has(c)), u => mine.some(([p, q]) => (u + 0.5 + shift) * CELL_M > p && (u + 0.5 + shift) * CELL_M < q));
      if (cells.length < 2) { count.atDoor++; continue; }
      count.kept++;
      if (LIST) list.push({ a, b, p: cells.map(c => [c.u, c.z, c.r, c.g, c.bl, c.sure]) });
      tufts.push(...tuftsOf(cells.map(c => ({ u: c.u + shift, z: c.z, tone: leafTone(c.r, c.g, c.bl) }))));
    }
    if (tufts.length) fronts.push({ a, b, tufts });
  }
}
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
let bytes = 0; const tiles = encodeFronts(fronts);
for (const [k, t] of tiles) { const s = JSON.stringify(t); bytes += s.length; writeFileSync(`${OUT}/${k}.json`, s); }
writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), attribution: 'Read from panorama images © Gemeente Amsterdam' })}\n`);
if (LIST) writeFileSync('artifacts/street-life/front-leaves-list.json', JSON.stringify(list));
console.log(count, { fronts: fronts.length, tufts: fronts.reduce((n, f) => n + f.tufts.length, 0), tiles: tiles.size, KB: Math.round(bytes / 1024) });
