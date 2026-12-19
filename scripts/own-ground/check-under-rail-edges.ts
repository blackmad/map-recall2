// The levelled streets under rail bridges (underRailFloors.json) close on the ground round them (lane viaduct-soffit-20261219;
// David on the Westerdokskade: "path still looks broken", "even worse here"): on a GRID_M grid over each floor and EDGE_M past
// it, below rider height, no point without ground (a hole: the sky shows), no step of STEP_M or more open under its edge, and
// along the street's own line no step of STEP_M.
//   npm run check:under-rail-edges -- [--only=way,way] [--json=<file>]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, maskChannelAt, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import type { UnderRailFloor } from '../../src/canalRecall/ownGround/underRail.ts';

const GRID_M = 0.5, EDGE_M = 2, STEP_M = 0.3, ABOVE_M = 2.2, SKIP = new Set(['ballast', 'track', 'furniture', 'hedge']);
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), only = arg('only')?.split(',');
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const floors = (JSON.parse(readFileSync(arg('floors') ?? 'src/canalRecall/ownGround/underRailFloors.json', 'utf8')) as UnderRailFloor[]).filter(f => !only || only.some(o => f.id.startsWith(`w${o}@`)));
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
type V = [number, number];
interface Hit { z: number; layer: string }
/** Every surface over a point of the cell, near `pts`. */
function columns(cells: readonly BuiltCell[], box: number[]): (x: number, y: number) => Hit[] {
  const at = new Map<string, { t: number[]; layer: string; c: BuiltCell }[]>();
  for (const c of cells) for (const [layer, m] of Object.entries(c.layers)) {
    if (!m?.indices || SKIP.has(layer)) continue;
    const P = m.positions, I = m.indices;
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, d] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], x0 = Math.min(P[a], P[b], P[d]), x1 = Math.max(P[a], P[b], P[d]), y0 = Math.min(P[a + 1], P[b + 1], P[d + 1]), y1 = Math.max(P[a + 1], P[b + 1], P[d + 1]);
      if (x1 < box[0] || x0 > box[2] || y1 < box[1] || y0 > box[3]) continue;
      const tri = { t: [P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[d], P[d + 1], P[d + 2]], layer, c };
      for (let i = Math.floor(Math.max(x0, box[0])); i <= Math.floor(Math.min(x1, box[2])); i++) for (let j = Math.floor(Math.max(y0, box[1])); j <= Math.floor(Math.min(y1, box[3])); j++) (at.get(`${i},${j}`) ?? at.set(`${i},${j}`, []).get(`${i},${j}`)!).push(tri);
    }
  }
  return (x, y) => {
    const out: Hit[] = [];
    for (const { t: s, layer, c } of at.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []) {
      const d = (s[4] - s[7]) * (s[0] - s[6]) + (s[6] - s[3]) * (s[1] - s[7]);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((s[4] - s[7]) * (x - s[6]) + (s[6] - s[3]) * (y - s[7])) / d, v = ((s[7] - s[1]) * (x - s[6]) + (s[0] - s[6]) * (y - s[7])) / d;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 || (layer === 'land' && c.mask && maskChannelAt(c.mask, x, y, 0) < 0.5)) continue;
      out.push({ z: s[2] * u + s[5] * v + s[8] * (1 - u - v), layer });
    }
    return out;
  };
}
const byCell = new Map<string, UnderRailFloor[]>();
for (const f of floors) { const m = f.pts[f.pts.length >> 1], k = store.cellAt(...(toLocal(m[0], m[1]) as V)); (byCell.get(k) ?? byCell.set(k, []).get(k)!).push(f); }
const rows: { id: string; holes: number; open: number; steps: number; worst: number; at: string[] }[] = [];
/** A street polygon is drawn whole by the cell of its centre, so ground near a cell's edge may be the next cell's: a street with a fault is judged again with the cells round it. */
const NEAR_M = 250, built = new Map<string, BuiltCell>();
const cellOf = async (k: string): Promise<BuiltCell> => { let c = built.get(k); if (!c) { if (built.size > 12) built.delete(built.keys().next().value!); c = buildCell(await store.cellInput(k, 0)); built.set(k, c); } return c; };
for (const [k, list] of byCell) {
  const own = await cellOf(k), datum = store.surface.datumNAP;
  for (const f of list) for (const round of [false, true]) {
    const near = new Set<string>();
    if (round) for (const p of f.pts) { const [x, y] = toLocal(p[0], p[1]); for (const dx of [-NEAR_M, 0, NEAR_M]) for (const dy of [-NEAR_M, 0, NEAR_M]) near.add(store.cellAt(x + dx, y + dy)); }
    near.delete(k);
    const cells = [own]; for (const q of near) cells.push(await cellOf(q));
    const pts = f.pts.map(p => toLocal(p[0], p[1]) as V), R = Math.max(...f.l, ...f.r) + EDGE_M, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const col = columns(cells, [Math.min(...xs) - R - 1, Math.min(...ys) - R - 1, Math.max(...xs) + R + 1, Math.max(...ys) + R + 1]);
    const top = (x: number, y: number, z: number) => { const h = col(x, y).filter(q => q.z < z + ABOVE_M); return { h, up: h.filter(q => q.layer !== 'deckBody').sort((p, q) => q.z - p.z)[0] }; };
    const seen = new Set<string>(), row = { id: f.id, holes: 0, open: 0, steps: 0, worst: 0, at: [] as string[] };
    const where = (what: string, x: number, y: number) => { if (row.at.length < 6) row.at.push(`${what} ${fromLocal(x, y).map(v => v.toFixed(5)).join(',')}`); };
    let last: number | null = null;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
      for (let s = 0; s < L; s += GRID_M) {
        const w = s / L, z = f.nap[i] + (f.nap[i + 1] - f.nap[i]) * w - datum, px = a[0] + (b[0] - a[0]) * w, py = a[1] + (b[1] - a[1]) * w;
        const line = top(px, py, z).up;
        if (line) { if (last !== null && Math.abs(line.z - last) > STEP_M) { row.steps++; where('step', px, py); } last = line.z; }
        const l = f.l[i] + (f.l[i + 1] - f.l[i]) * w + EDGE_M, r = f.r[i] + (f.r[i + 1] - f.r[i]) * w + EDGE_M;
        for (let o = -r; o <= l; o += GRID_M) {
          const x = Math.round((px + n[0] * o) / GRID_M) * GRID_M + 0.01, y = Math.round((py + n[1] * o) / GRID_M) * GRID_M + 0.01, key = `${x},${y}`;
          if (seen.has(key) || store.cellAt(x, y) !== k) continue;
          seen.add(key);
          const h = col(x, y), low = h.filter(q => q.layer !== 'deckBody').sort((p, q) => q.z - p.z).filter(q => q.z < z + ABOVE_M)[0];
          // Ground higher than the rider looks is the bank behind a wall.
          if (!low) { if (!h.some(q => q.layer !== 'deckTop' && q.z < z + 8)) { row.holes++; where('hole', x, y); } continue; }
          for (const [dx, dy] of [[GRID_M, 0], [-GRID_M, 0], [0, GRID_M], [0, -GRID_M]]) {
            const m = top(x + dx, y + dy, z).up;
            if (!m || m.layer === 'water' || low.z - m.z < STEP_M) continue;
            // Closed where something of this point reaches down to the lower side: the land tucked under, a wall or a quay.
            if (h.some(q => q.z <= m.z + 0.12) || col(x + dx / 2, y + dy / 2).some(q => q.z > m.z + 0.12 && q.z < low.z - 0.05) || low.z - m.z < GRID_M * 1.5) continue;
            row.open++; row.worst = Math.max(row.worst, low.z - m.z); where('open', x, y); break;
          }
        }
      }
    }
    const fault = row.holes + row.open + row.steps > 0;
    if (!fault || round) { rows.push(row); break; }
  }
}
const sum = (k: 'holes' | 'open' | 'steps') => rows.reduce((s, r) => s + r[k], 0), hurt = rows.filter(r => r.holes || r.open || r.steps).sort((a, b) => b.holes + b.open + b.steps - a.holes - a.open - a.steps);
console.log(`${rows.length} levelled streets: ${rows.filter(r => r.holes).length} with a hole (${sum('holes')} points), ${rows.filter(r => r.open).length} with an open edge (${sum('open')}), ${rows.filter(r => r.steps).length} with a step on the line (${sum('steps')})`);
for (const r of hurt) console.log(`  ${r.id}: holes ${r.holes}, open ${r.open} (worst ${r.worst.toFixed(2)} m), steps ${r.steps}: ${r.at.join('; ')}`);
const json = arg('json'); if (json) writeFileSync(json, JSON.stringify(rows, null, 1));
