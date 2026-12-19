// Foot and cycle bridges inside the A10 ring are clear to ride on and off (David, 2026-12-19, 9f353ddb Geert Geertsenbrug: "brown
// wall"). Along each bridge way and END_M past both its ends, at rider width, the drawn triangles between LOW and HIGH over the
// riding surface block it; a sample without a drawn surface within HOLE_M of it is a hole; and a flat deck's sag under the line
// between its banks is measured. The map's line often lies a metre or two beside the bridge the survey draws, so the whole line is
// tried at offsets up to SHIFT_M to either side and the clearest one counts: a bridge is blocked when no straight ride over it is free.
//   npm run check:footbridge-ends [-- --root=<checkout>] [--cells=-4_0,...] [--json=<file>] [--shard=1/3]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { ringCells } from './levels/ringCells.ts';

type V = [number, number];
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const root = resolve(arg('root') ?? '.'), at = (p: string) => pathToFileURL(`${root}/src/canalRecall/ownGround/${p}`).href;
const { GroundStore, toLocal } = await import(at('groundStore.ts')) as typeof import('../../src/canalRecall/ownGround/groundStore.ts');
const { buildCell } = await import(at('groundCell.ts')) as typeof import('../../src/canalRecall/ownGround/groundCell.ts');
const HALF = 0.6, LOW = 0.35, HIGH = 2.2, END_M = 4, STEP_M = 0.5, HOLE_M = 0.45, SHIFT_M = 2, SHIFT_STEP_M = 0.5;
const LIGHT = new Set(['footway', 'cycleway', 'path', 'pedestrian']);
/** Named regressions: the bridge must exist in the census and be clear. */
export const NAMED = [{ way: 30487702, note: '9f353ddb Geert Geertsenbrug: a park wall across both deck ends' }];

const read = async (p: string) => { const b = readFileSync(`${root}/public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const [si, sn] = (arg('shard') ?? '1/1').split('/').map(Number);
const keys = arg('cells')?.split(',') ?? ringCells().filter((_, i) => i % sn === si - 1);
interface Row { way: number; name: string; at: V; len: number; blocked: Record<string, number>; where: V | null; holes: number; sag: number }
const rows: Row[] = [];
const { fromLocal } = await import(at('groundStore.ts')) as typeof import('../../src/canalRecall/ownGround/groundStore.ts');
for (const key of keys) {
  const input = await store.cellInput(key, 0);
  const ways = (input.osm?.ways ?? []).filter(w => LIGHT.has(w.tags.highway) && w.tags.bridge && w.tags.bridge !== 'no').map(w => ({ w, p: w.g.map(q => toLocal(q[0], q[1]) as V) }))
    .filter(({ p }) => store.cellAt(...p[p.length >> 1]) === key);
  if (!ways.length) continue;
  const cell = buildCell(input), B = 8, grid = new Map<string, { layer: string; v: number[] }[]>();
  const boxes = ways.map(({ p }) => [Math.min(...p.map(q => q[0])) - 8, Math.min(...p.map(q => q[1])) - 8, Math.max(...p.map(q => q[0])) + 8, Math.max(...p.map(q => q[1])) + 8]);
  for (const [layer, m] of Object.entries(cell.layers)) {
    if (!m?.indices || layer === 'water') continue;
    const P = m.positions, I = m.indices;
    for (let t = 0; t < I.length; t += 3) {
      const v = [0, 1, 2].flatMap(q => [P[I[t + q] * 3], P[I[t + q] * 3 + 1], P[I[t + q] * 3 + 2]]);
      const x0 = Math.min(v[0], v[3], v[6]), x1 = Math.max(v[0], v[3], v[6]), y0 = Math.min(v[1], v[4], v[7]), y1 = Math.max(v[1], v[4], v[7]);
      if (!boxes.some(b => x1 >= b[0] && x0 <= b[2] && y1 >= b[1] && y0 <= b[3])) continue;
      for (let i = Math.floor(x0 / B); i <= Math.floor(x1 / B); i++) for (let j = Math.floor(y0 / B); j <= Math.floor(y1 / B); j++) { const k = `${i},${j}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push({ layer, v }); }
    }
  }
  const ride = (p: V[], off: number) => {
    const st: V[] = [], ext = (a: V, b: V): V => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * END_M, a[1] + (a[1] - b[1]) / l * END_M]; };
    const q0 = p[0], q1 = p[p.length - 1], W = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, shifted = p.map(q => [q[0] - (q1[1] - q0[1]) / W * off, q[1] + (q1[0] - q0[0]) / W * off] as V);
    const line = [ext(shifted[0], shifted[1]), ...shifted, ext(shifted[shifted.length - 1], shifted[shifted.length - 2])];
    for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP_M)); for (let k = 0; k < n; k++) st.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    st.push(line[line.length - 1]);
    const z = st.map(q => store.surface.height(q[0], q[1])), blocked: Record<string, number> = {}; let where: V | null = null, holes = 0;
    for (let i = 0; i + 1 < st.length; i++) {
      const [ax, ay] = st[i], L = Math.hypot(st[i + 1][0] - ax, st[i + 1][1] - ay), ux = (st[i + 1][0] - ax) / L, uy = (st[i + 1][1] - ay) / L;
      let cover = false; const hit = new Set<string>();
      for (const { layer, v } of grid.get(`${Math.floor(ax / B)},${Math.floor(ay / B)}`) ?? []) {
        const q: number[][] = [0, 3, 6].map(o => { const x = v[o] - ax, y = v[o + 1] - ay, s = x * ux + y * uy; return [s, y * ux - x * uy, v[o + 2] - (z[i] + (z[i + 1] - z[i]) * s / L)]; });
        const c = (a: number[], b: number[]) => a[0] * b[1] - a[1] * b[0], d = [c(q[1], q[2]), c(q[2], q[0]), c(q[0], q[1])], S = d[0] + d[1] + d[2];
        if (Math.abs(S) > 1e-6 && (d.every(e => e >= 0) || d.every(e => e <= 0)) && Math.abs((d[0] * q[0][2] + d[1] * q[1][2] + d[2] * q[2][2]) / S) < HOLE_M) cover = true;
        let poly = q;
        for (const [a, lo, hi] of [[0, 0, L], [1, -HALF, HALF], [2, LOW, HIGH]] as const) for (const [lim, sign] of [[lo, 1], [hi, -1]] as const) {
          const out: number[][] = [];
          for (let n = 0; n < poly.length; n++) { const A = poly[n], C = poly[(n + 1) % poly.length], da = (A[a] - lim) * sign, db = (C[a] - lim) * sign; if (da > 1e-6) out.push(A); if ((da > 1e-6) !== (db > 1e-6)) { const f = da / (da - db); out.push(A.map((e, r) => e + (C[r] - e) * f)); } }
          poly = out;
        }
        if (poly.length >= 3) hit.add(layer);
      }
      for (const l of hit) { blocked[l] = (blocked[l] ?? 0) + 1; where ??= fromLocal(ax, ay) as V; }
      if (!cover) holes++;
    }
    // The sag: how far the riding surface falls under the line between the way's own ends.
    let sag = 0; for (let i = 0; i < st.length; i++) sag = Math.max(sag, z[0] + (z[z.length - 1] - z[0]) * i / (st.length - 1) - z[i]);
    return { blocked, where, holes, sag, stations: st.length };
  };
  for (const { w, p } of ways) {
    const tries: ReturnType<typeof ride>[] = [], bad = (r: ReturnType<typeof ride>) => Object.values(r.blocked).reduce((x, v) => x + v, 0) + r.holes;
    for (let k = 0; k <= SHIFT_M / SHIFT_STEP_M && !tries.some(r => bad(r) === 0); k++) for (const side of k ? [1, -1] : [1]) tries.push(ride(p, k * SHIFT_STEP_M * side));
    const { blocked, where, holes, sag, stations } = tries.reduce((m, r) => (bad(r) < bad(m) ? r : m));
    const mid = fromLocal(...p[p.length >> 1]) as V;
    rows.push({ way: w.id, name: w.tags.name ?? '', at: mid.map(v => +v.toFixed(5)) as V, len: +(stations * STEP_M).toFixed(0), blocked, where: where && where.map(v => +v.toFixed(6)) as V, holes: +(holes * STEP_M).toFixed(1), sag: +sag.toFixed(2) });
  }
}
if (arg('json')) writeFileSync(arg('json')!, JSON.stringify(rows));
const bad = rows.filter(r => Object.keys(r.blocked).length), by: Record<string, number> = {};
for (const r of bad) for (const l of Object.keys(r.blocked)) by[l] = (by[l] ?? 0) + 1;
console.log(`${rows.length} foot and cycle bridges, ${bad.length} with something drawn across the rider ${JSON.stringify(by)}; ${rows.filter(r => r.holes > 1).length} with over 1 m without a surface; ${rows.filter(r => r.sag > 0.5).length} sag over 0.5 m`);
if (process.argv.includes('--list')) for (const r of bad) console.log(`  way ${r.way} ${r.name} ${JSON.stringify(r.blocked)} at ${r.where}`);
for (const n of NAMED) { const r = rows.find(q => q.way === n.way); if (r && Object.keys(r.blocked).length) { console.log(`NAMED blocked: ${n.way} ${n.note} ${JSON.stringify(r.blocked)}`); process.exitCode = 1; } }
