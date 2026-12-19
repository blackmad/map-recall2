// Green beds standing in pits (lane green-beds-20261219, David's "weird green gaps" on the Haarlemmer Houttuinen): the top
// surface of each cell on a RES grid, its green pieces (connected samples), and at their border how far the green stands
// under the paving beside it. A piece is enclosed when at least ENCLOSED of its border is paving; sunk when its median
// border drop is over SUNK_M.
//
//   node --import tsx scripts/own-ground/measure-green-beds.ts [--cells=a,b] [--shard=i/n] [--at=lng,lat,r] [--store='{"underRail":false}'] [--input='{"seamSkirts":false}'] [--out=f.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { SURFACE_LAYERS } from '../../src/canalRecall/ownGround/groundAudit.ts';
import { ringCells } from './levels/ringCells.ts';

export const RES = 0.25, ENCLOSED = 0.8, SUNK_M = 0.05, MAX_BED_M2 = 2000, MIN_BED_M2 = 0.5;
const GREEN: ReadonlySet<GroundLayer> = new Set(['park', 'wood', 'lawn', 'bed', 'shrub', 'bark', 'garden'] as GroundLayer[]);
const PAVED: ReadonlySet<GroundLayer> = new Set(['land', 'square', 'parking', 'parkGravel', 'parkPath', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'kerb'] as GroundLayer[]);
export interface Bed { x: number; y: number; m2: number; layer: string; beside: string; enclosed: number; drop: number; p90: number }

export function greenBeds(cell: Pick<BuiltCell, 'rect' | 'layers'>): Bed[] {
  const [x0, y0, x1, y1] = cell.rect, w = Math.ceil((x1 - x0) / RES), h = Math.ceil((y1 - y0) / RES);
  const z = new Float32Array(w * h).fill(-Infinity), own = new Int8Array(w * h).fill(-1), names = [...new Set<GroundLayer>([...SURFACE_LAYERS, 'kerb', 'water', 'deckTop'])];
  names.forEach((name, n) => {
    const m = cell.layers[name]; if (!m) return;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, det = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]);
      if (Math.abs(det) < 1e-6) continue;
      const lo = (k: number, o: number) => Math.max(0, Math.ceil((Math.min(p[a + k], p[b + k], p[c + k]) - o) / RES - 0.5)), hi = (k: number, o: number, n1: number) => Math.min(n1 - 1, Math.floor((Math.max(p[a + k], p[b + k], p[c + k]) - o) / RES - 0.5));
      for (let j = lo(1, y0), j1 = hi(1, y0, h); j <= j1; j++) for (let i = lo(0, x0), i1 = hi(0, x0, w); i <= i1; i++) {
        const x = x0 + (i + 0.5) * RES, y = y0 + (j + 0.5) * RES, u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / det, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const q = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2], k = j * w + i;
        if (q > z[k]) { z[k] = q; own[k] = n; }
      }
    }
  });
  const green = names.map(n => GREEN.has(n)), paved = names.map(n => PAVED.has(n)), seen = new Uint8Array(w * h), out: Bed[] = [];
  for (let s = 0; s < own.length; s++) {
    if (seen[s] || own[s] < 0 || !green[own[s]]) continue;
    const list = [s]; seen[s] = 1;
    const drops: number[] = [], by: Record<string, number> = {}, beside: Record<string, number> = {};
    let border = 0, edge = false, sx = 0, sy = 0;
    for (let q = 0; q < list.length; q++) {
      const k = list[q], i = k % w, j = (k - i) / w;
      sx += i; sy += j; by[names[own[k]]] = (by[names[own[k]]] ?? 0) + 1;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const I = i + di, J = j + dj;
        if (I < 0 || J < 0 || I >= w || J >= h) { edge = true; continue; }
        const n = J * w + I;
        if (own[n] >= 0 && green[own[n]]) { if (!seen[n]) { seen[n] = 1; list.push(n); } continue; }
        border++;
        if (own[n] >= 0 && paved[own[n]]) { drops.push(z[n] - z[k]); beside[names[own[n]]] = (beside[names[own[n]]] ?? 0) + 1; }
      }
    }
    const m2 = list.length * RES * RES;
    if (edge || m2 < MIN_BED_M2 || m2 > MAX_BED_M2 || drops.length < ENCLOSED * border) continue;
    drops.sort((a, b) => a - b);
    const top = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[1] - a[1])[0][0];
    // The sample nearest the piece's middle (a ring's centroid can lie outside it).
    const cx = sx / list.length, cy = sy / list.length;
    const near = list.reduce((b, k) => { const d = (k % w - cx) ** 2 + (Math.floor(k / w) - cy) ** 2; return d < b[1] ? [k, d] as const : b; }, [s, Infinity] as readonly [number, number])[0];
    out.push({ x: x0 + (near % w + 0.5) * RES, y: y0 + (Math.floor(near / w) + 0.5) * RES, m2, layer: top(by), beside: top(beside), enclosed: drops.length / border, drop: drops[drops.length >> 1], p90: drops[Math.floor(drops.length * 0.9)] });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...JSON.parse(arg('store') ?? '{}') });
  await store.init();
  const at = arg('at')?.split(',').map(Number), p = at && toLocal(at[0], at[1]);
  const [si, sn] = (arg('shard') ?? '0/1').split('/').map(Number);
  const cells = (p ? [store.cellAt(p[0], p[1])] : arg('cells')?.split(',') ?? ringCells()).filter((_, i) => i % sn === si).filter(k => store.covers(k));
  const rows: (Bed & { cell: string; at: number[] })[] = [];
  let ms = 0;
  for (const cell of cells) {
    const built = buildCell({ ...await store.cellInput(cell, 0), ...JSON.parse(arg('input') ?? '{}') });
    ms += built.stats.buildMs;
    for (const b of greenBeds(built)) if (!p || Math.hypot(b.x - p[0], b.y - p[1]) <= at![2]) rows.push({ cell, at: fromLocal(b.x, b.y).map(v => +v.toFixed(6)), ...b });
  }
  const sunk = rows.filter(r => r.drop > SUNK_M).sort((a, b) => b.drop - a.drop);
  for (const r of (p ? rows : sunk.slice(0, 15))) console.log(`${r.at.join(',')} ${r.cell} ${r.layer} in ${r.beside} ${r.m2.toFixed(1)} m2 enclosed ${(r.enclosed * 100).toFixed(0)}% drop ${(r.drop * 100).toFixed(1)} cm p90 ${(r.p90 * 100).toFixed(1)}`);
  console.log(`cells ${cells.length}: ${rows.length} enclosed beds, ${sunk.length} over ${SUNK_M * 100} cm under their paving (${sunk.reduce((a, r) => a + r.m2, 0).toFixed(0)} m2), over 10 cm ${sunk.filter(r => r.drop > 0.1).length}, over 20 cm ${sunk.filter(r => r.drop > 0.2).length}; build ${ms.toFixed(0)} ms`);
  if (arg('out')) writeFileSync(arg('out')!, JSON.stringify(rows));
}
