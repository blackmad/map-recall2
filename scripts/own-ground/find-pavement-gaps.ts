// Which small holes in the survey's pavement show bare land (rule and why: src/canalRecall/ownGround/pavementGaps.ts).
//
//   npx tsx scripts/own-ground/find-pavement-gaps.ts --shard 1/3 --out /tmp/gaps-1.json [--all /tmp/all-1.json] [--cells -1_-3,2_-3]
//
// Builds each ground cell that has such a hole and looks from above at a point in every hole and at the pavement beside it.
// The holes that are pits go to --out, decimetres; join the shards into scripts/own-ground/pavement-gaps.json, which
// build-pavement-gaps.ts reads. --all writes what lies on top in every hole. About 15 s a cell; only needed again for a new survey.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { pavementGaps } from '../../src/canalRecall/ownGround/pavementGaps.ts';
import { pointInside } from '../../src/canalRecall/ownGround/ringPoint.ts';
import type { RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';

const argOf = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = 'public/data/extracts/amsterdam', DIR = `${ROOT}/roads-v1/cells-v3`;
const read = async (p: string) => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const files = readdirSync(DIR).filter(f => f.endsWith('.json.gz')).sort();
const points = pavementGaps(files.map(f => JSON.parse(gunzipSync(readFileSync(`${DIR}/${f}`)).toString()) as RoadCell)).map(g => ({ at: pointInside(g.ring), beside: g.beside }));
const [part, of] = (argOf('--shard') ?? '1/1').split('/').map(Number), only = argOf('--cells')?.split(',');
const keys = files.map(f => f.split('.')[0]).filter((k, i) => (only ? only.includes(k) : i % of === part - 1));

/** A hole is a pit when its top lies this far under the pavement beside it (m), and nothing of its own is drawn in it. Deeper ones are a stair, a street below or the water. */
const PIT_M = 0.07, PIT_MAX_M = 0.35, BARE = new Set(['land', 'square', 'parking', 'asphalt', 'paving', 'klinker', 'parkGravel']), PAVED = new Set(['paving', 'kerb', 'asphalt', 'klinker', 'square']);
/** What stands on the pavement where it was measured (a bench) is no taller. */
const FURNITURE_MAX_M = 1.1;
/** Where the land itself drops more than this over a metre, the hole is a bank's wall or stair. */
const SLOPE_MAX = 0.15;
const slopeAt = (g: (x: number, y: number) => number, x: number, y: number) => Math.max(...[[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]].flatMap(([a, b]) => [-1, 0, 1].map(t => Math.abs(g(x + a * (t + 0.5), y + b * (t + 0.5)) - g(x + a * (t - 0.5), y + b * (t - 0.5))))));
/** What lies on top at a hole, or at the pavement beside it. */
interface Seen { at: [number, number]; x: number; y: number; z: number; layer: string }
const all: unknown[] = [];
const out: [number, number][] = [], tops: Record<string, number> = {};
let store: GroundStore | null = null;
for (const [n, key] of keys.entries()) {
  // A fresh store now and then: one keeps every cell it has read.
  if (!store || n % 8 === 0) { store = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init(); }
  const [x0, y0, x1, y1] = store.cellRect(key);
  const spot = (p: [number, number]): Seen => ({ at: p, x: p[0] / 10, y: p[1] / 10, z: -Infinity, layer: 'none' });
  const here = points.filter(({ at: p }) => p[0] / 10 >= x0 && p[0] / 10 < x1 && p[1] / 10 >= y0 && p[1] / 10 < y1).map(p => ({ hole: spot(p.at), beside: spot(p.beside) }));
  if (!here.length) continue;
  const seen = here.flatMap(h => [h.hole, h.beside]);
  const grid = new Map<string, Seen[]>(), G = 4;
  for (const s of seen) { const k = `${Math.floor(s.x / G)},${Math.floor(s.y / G)}`, l = grid.get(k); if (l) l.push(s); else grid.set(k, [s]); }
  const { layers } = buildCell(await store.cellInput(key, 0));
  for (const [layer, mesh] of Object.entries(layers)) {
    if (!mesh || layer === 'bollard') continue;
    const p = mesh.positions, ix = mesh.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, d = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]);
      if (Math.abs(d) < 1e-6) continue;
      const i1 = Math.floor(Math.max(p[a], p[b], p[c]) / G), j1 = Math.floor(Math.max(p[a + 1], p[b + 1], p[c + 1]) / G);
      for (let i = Math.floor(Math.min(p[a], p[b], p[c]) / G); i <= i1; i++) for (let j = Math.floor(Math.min(p[a + 1], p[b + 1], p[c + 1]) / G); j <= j1; j++) for (const s of grid.get(`${i},${j}`) ?? []) {
        const u = ((p[b + 1] - p[c + 1]) * (s.x - p[c]) + (p[c] - p[b]) * (s.y - p[c + 1])) / d, v = ((p[c + 1] - p[a + 1]) * (s.x - p[c]) + (p[a] - p[c]) * (s.y - p[c + 1])) / d;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
        if (z > s.z) { s.z = z; s.layer = layer; }
      }
    }
  }
  for (const { hole: s, beside } of here) {
    const deep = beside.z - s.z, k = `${s.layer}${deep >= PIT_M ? ' pit' : ''}`;
    tops[k] = (tops[k] ?? 0) + 1;
    all.push([+s.at[0].toFixed(1), +s.at[1].toFixed(1), s.layer, beside.layer, +deep.toFixed(2)]);
    const pit = BARE.has(s.layer) && deep >= PIT_M && (deep <= PIT_MAX_M && PAVED.has(beside.layer) || s.layer === 'land' && beside.layer === 'furniture' && deep < FURNITURE_MAX_M);
    if (pit && slopeAt(store.surface.ground, s.x, s.y) <= SLOPE_MAX) out.push([Math.round(s.at[0] * 10) / 10, Math.round(s.at[1] * 10) / 10]);
  }
  writeFileSync(argOf('--out') ?? '/tmp/pavement-gaps.json', JSON.stringify(out));
  if (argOf('--all')) writeFileSync(argOf('--all')!, JSON.stringify(all));
  console.log(`${n + 1}/${keys.length} ${key} ${here.length} holes, pits so far ${out.length}`);
}
console.log(JSON.stringify(tops), 'done');
