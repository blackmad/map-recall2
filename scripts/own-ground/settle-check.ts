// Levels with and without the settled ground (levels/settle.ts) on the same cells: the audit's defects, seam tears, triangles,
// bytes and build time, so the T1/T2 fix cannot trade poke for cracks or slits (lane ground-tonight-20261218).
//   node --import tsx scripts/own-ground/settle-check.ts [--cells=-4_-1,0_0] [--time=3]
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { auditCell, SURFACE_LAYERS } from '../../src/canalRecall/ownGround/groundAudit.ts';
import { seamTears, type SeamEdge } from '../../src/canalRecall/ownGround/seamTears.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true, levels: true });
await store.init();
const times = Number(arg('time') ?? 0), sum: Record<string, [number, number]> = {};
const put = (k: string, i: 0 | 1, v: number) => { (sum[k] ??= [0, 0])[i] += v; };
/** The slit area of the tears whose upper edge no other ground surface covers (a lowered piece under the paving gapes unseen), m2. */
function inSight(cell: BuiltCell, list: readonly SeamEdge[], side: 0 | 1): number {
  const R = 0.25, [x0, y0, x1] = cell.rect, w = Math.ceil((x1 - x0) / R), top = new Float32Array(w * w).fill(-Infinity);
  for (const l of SURFACE_LAYERS) { const m = cell.layers[l]; if (!m) continue; const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, det = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]); if (Math.abs(det) < 1e-9) continue;
      const lo = (k: number, o: number) => Math.max(0, Math.ceil((Math.min(p[a + k], p[b + k], p[c + k]) - o) / R - 0.5)), hi = (k: number, o: number) => Math.min(w - 1, Math.floor((Math.max(p[a + k], p[b + k], p[c + k]) - o) / R - 0.5));
      for (let j = lo(1, y0); j <= hi(1, y0); j++) for (let i = lo(0, x0); i <= hi(0, x0); i++) { const x = x0 + (i + 0.5) * R, y = y0 + (j + 0.5) * R, u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / det, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / det; if (u < 0 || v < 0 || u + v > 1) continue; const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2], k = j * w + i; if (z > top[k]) top[k] = z; } } }
  let m = 0;
  for (const e of list) {
    const p = cell.layers[e.layer]!.positions, z = (p[e.u * 3 + 2] + p[e.v * 3 + 2]) / 2, i = Math.floor((e.x - x0) / R), j = Math.floor((e.y - y0) / R);
    let hidden = true;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (!(top[(j + dj) * w + i + di] > z + 0.003)) hidden = false;
    if (!hidden) { m += e.m2; const d = e.depth > 0.3 ? 'deep' : 'shallow', k = `  in sight ${e.layer} ${d}`; put(k, side, e.m2); }
  }
  return m;
}

for (const key of (arg('cells') ?? '-4_-1,-4_-2,-2_-2,-3_-1,-1_-1,-1_1,1_0').split(',')) for (const i of [0, 1] as const) {
  const input = await store.cellInput(key, 0), cellInput = i ? input : { ...input, settle: undefined };
  if (times) { const ms: number[] = []; for (let t = 0; t < times; t++) { const t0 = performance.now(); buildCell(cellInput); ms.push(performance.now() - t0); } put('median build ms', i, ms.sort((a, b) => a - b)[times >> 1]); continue; }
  const cell = buildCell(cellInput), d = auditCell({ cell, dtm: store.surface.relief, noTJunctions: true }).total.d as unknown as Record<string, number>;
  for (const [f, v] of Object.entries(d)) if (typeof v === 'number') put(f, i, v);
  const layers = Object.fromEntries(Object.entries(cell.layers).map(([l, m]) => [l, { positions: Array.from(m!.positions), uvs: Array.from(m!.uvs), indices: Array.from(m!.indices) }]));
  const tears = seamTears(layers as never); put('seam tears', i, tears.list.length);
  put('seam tears in sight (m2)', i, inSight(cell, tears.list, i));
  put('triangles', i, cell.stats.triangles); put('MB', i, cell.stats.bytes / 1e6);
}
for (const [k, [a, b]] of Object.entries(sum)) if (a || b) console.log(`${k}: ${a.toFixed(1)} -> ${b.toFixed(1)}`);
