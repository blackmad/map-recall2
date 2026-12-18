// Ripple and spikes on the car carriageways (levels step 2): the built `asphalt` layer of every cell in the A10 ring,
// one store state per run, written as JSON for --compare.
//
//   ripple  the RMS of the second difference of the asphalt's height sampled every 2 m (--step) along each ground-level car way
//           (OSM, carriageSmooth.ts isGroundCarWay), per way and per 100 m of way
//   spike   asphalt triangles with a vertex more than SPIKE_M off the least-squares plane of its mesh neighbours
//
//   npx tsx scripts/own-ground/levels-ripple.ts --out off.json [--opts '{"levels":true}'] [--cells=a,b]
//   npx tsx scripts/own-ground/levels-ripple.ts --compare off.json on.json        # ring totals and the top 5 places
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type PackedMesh } from '../../src/canalRecall/ownGround/groundCell.ts';
import { isGroundCarWay, profileStations } from '../../src/canalRecall/ownGround/levels/carriageSmooth.ts';
import { ringCells } from './levels/ringCells.ts';

const ROOT = 'public/data/extracts/amsterdam', SPIKE_M = 0.5;
const args = process.argv.slice(2);
const flag = (k: string): string | undefined => { const a = args.find(x => x.startsWith(`--${k}=`)); if (a) return a.slice(k.length + 3); const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

interface CellOut { ways: { id: number; name: string; m: number; ss: number; n: number; at: [number, number] }[]; spikes: number; tris: number; spikeAt: [number, number][] }
type Out = Record<string, CellOut>;

/** Height of the mesh at (x, y): the lowest asphalt triangle over the point (a ground-level way runs under any deck over it). */
function sampler(m: PackedMesh): (x: number, y: number) => number {
  const P = m.positions, I = m.indices, G = 4, grid = new Map<number, number[]>();
  for (let t = 0; t < I.length; t += 3) {
    const xs = [P[I[t] * 3], P[I[t + 1] * 3], P[I[t + 2] * 3]], ys = [P[I[t] * 3 + 1], P[I[t + 1] * 3 + 1], P[I[t + 2] * 3 + 1]];
    for (let gx = Math.floor(Math.min(...xs) / G); gx <= Math.floor(Math.max(...xs) / G); gx++) for (let gy = Math.floor(Math.min(...ys) / G); gy <= Math.floor(Math.max(...ys) / G); gy++) {
      const k = gx * 100003 + gy; (grid.get(k) ?? grid.set(k, []).get(k)!).push(t);
    }
  }
  return (x, y) => {
    let best = NaN;
    for (const t of grid.get(Math.floor(x / G) * 100003 + Math.floor(y / G)) ?? []) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, l2 = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const z = l1 * P[a + 2] + l2 * P[b + 2] + l3 * P[c + 2];
      if (!(z >= best)) best = z;
    }
    return best;
  };
}

/** Triangles with a vertex more than SPIKE_M off the plane fitted through its neighbours (≥3 of them). */
function spikes(m: PackedMesh): { n: number; at: [number, number][] } {
  const P = m.positions, I = m.indices, nv = P.length / 3;
  // Vertices welded by position (the packer may split them per triangle).
  const weld = new Map<string, number>(), id = new Int32Array(nv);
  for (let i = 0; i < nv; i++) { const k = `${Math.round(P[i * 3] * 100)}:${Math.round(P[i * 3 + 1] * 100)}`; id[i] = weld.get(k) ?? (weld.set(k, i), i); }
  const nb = new Map<number, Set<number>>();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[I[t + e]], b = id[I[t + (e + 1) % 3]]; if (a === b) continue; (nb.get(a) ?? nb.set(a, new Set()).get(a)!).add(b); (nb.get(b) ?? nb.set(b, new Set()).get(b)!).add(a); }
  const bad = new Set<number>();
  for (const [v, s] of nb) {
    if (s.size < 3) continue;
    // Least squares z = a x + b y + c over the neighbours, relative to v.
    let sxx = 0, sxy = 0, syy = 0, sx = 0, sy = 0, sz = 0, sxz = 0, syz = 0, n = 0;
    for (const u of s) { const x = P[u * 3] - P[v * 3], y = P[u * 3 + 1] - P[v * 3 + 1], z = P[u * 3 + 2]; sxx += x * x; sxy += x * y; syy += y * y; sx += x; sy += y; sz += z; sxz += x * z; syz += y * z; n++; }
    const M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], r = [sxz, syz, sz];
    const det = (A: number[][]) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
    const D = det(M);
    if (Math.abs(D) < 1e-6) continue;
    const c = det([[sxx, sxy, sxz], [sxy, syy, syz], [sx, sy, sz]]) / D;
    void r;
    if (Math.abs(P[v * 3 + 2] - c) > SPIKE_M) bad.add(v);
  }
  let n = 0;
  const at: [number, number][] = [];
  for (let t = 0; t < I.length; t += 3) { const v = [0, 1, 2].map(e => id[I[t + e]]).find(q => bad.has(q)); if (v !== undefined) { n++; if (at.length < 50) at.push([P[v * 3], P[v * 3 + 1]]); } }
  return { n, at };
}

/** Station spacing along the way (`--step=`, default 2 m; 10 m reads the long-wave ripple the drape keeps). */
const STEP_M = Number(process.argv.find(a => a.startsWith('--step='))?.slice(7) ?? 2);

async function main(): Promise<void> {
  if (args[0] === '--compare') {
    const a = JSON.parse(readFileSync(args[1], 'utf8')) as Out, b = JSON.parse(readFileSync(args[2], 'utf8')) as Out;
    const tot = (o: Out) => { let ss = 0, n = 0, m = 0, sp = 0, tr = 0; for (const c of Object.values(o)) { for (const w of c.ways) { ss += w.ss; n += w.n; m += w.m; } sp += c.spikes; tr += c.tris; } return { rippleMmRms: Math.round(Math.sqrt(ss / Math.max(1, n)) * 10000) / 10, km: Math.round(m / 100) / 10, spikes: sp, tris: tr }; };
    console.log(JSON.stringify({ off: tot(a), on: tot(b) }));
    const ways = (o: Out) => new Map(Object.values(o).flatMap(c => c.ways).map(w => [w.id, w]));
    const wa = ways(a), wb = ways(b);
    const rows = [...wa.values()].filter(w => w.m >= 100 && wb.has(w.id)).map(w => { const v = wb.get(w.id)!; return { id: w.id, name: w.name, m: Math.round(w.m), off: Math.sqrt(w.ss / w.n), on: Math.sqrt(v.ss / v.n), at: w.at }; });
    const fmt = (r: typeof rows[number]) => `w${r.id} ${r.name || '(no name)'} ${r.m} m @ ${r.at.map(v => v.toFixed(5)).join(',')}: ${(r.off * 1000).toFixed(1)} → ${(r.on * 1000).toFixed(1)} mm`;
    console.log('top 5 ripple off:'); for (const r of [...rows].sort((x, y) => y.off - x.off).slice(0, 5)) console.log('  ' + fmt(r));
    console.log('top 5 ripple on:'); for (const r of [...rows].sort((x, y) => y.on - x.on).slice(0, 5)) console.log('  ' + fmt(r));
    const cells = (o: Out) => Object.entries(o).sort((x, y) => y[1].spikes - x[1].spikes).slice(0, 5).map(([k, c]) => `${k} ${c.spikes}${c.spikeAt[0] ? ` @ ${fromLocal(c.spikeAt[0][0], c.spikeAt[0][1]).map(v => v.toFixed(5)).join(',')}` : ''}`);
    console.log(`top 5 spike cells off: ${cells(a).join('; ')}`);
    console.log(`top 5 spike cells on:  ${cells(b).join('; ')}`);
    return;
  }
  const opts = flag('opts') ? JSON.parse(flag('opts')!) as Record<string, unknown> : {};
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...opts });
  await store.init();
  const keys = flag('cells')?.split(',') ?? ringCells();
  const out: Out = {};
  for (const key of keys) {
    if (!store.covers(key)) continue;
    const input = await store.cellInput(key, 0), cell = buildCell(input), m = cell.layers.asphalt;
    if (!m) continue;
    const z = sampler(m), [x0, y0, x1, y1] = cell.rect;
    const c: CellOut = { ways: [], ...(() => { const s = spikes(m); return { spikes: s.n, spikeAt: s.at.slice(0, 3) }; })(), tris: m.indices.length / 3 };
    for (const w of input.osm?.ways ?? []) {
      if (!isGroundCarWay(w.tags)) continue;
      const pts = w.g.map(p => toLocal(p[0], p[1]));
      // Runs of stations inside the cell on asphalt: the ripple of each run (a gap breaks the run).
      let run: number[] = [], ss = 0, n = 0, m2 = 0;
      const flush = () => { if (run.length >= 3) { for (let i = 1; i + 1 < run.length; i++) { const d = run[i - 1] - 2 * run[i] + run[i + 1]; ss += d * d; n++; } m2 += (run.length - 1) * STEP_M; } run = []; };
      for (const q of profileStations(pts, STEP_M)) { const [x, y] = q.p; const v = x >= x0 && x < x1 && y >= y0 && y < y1 ? z(x, y) : NaN; if (v === v) run.push(v); else flush(); }
      flush();
      if (n) { const mid = pts[pts.length >> 1]; c.ways.push({ id: w.id, name: w.tags.name ?? '', m: m2, ss, n, at: fromLocal(mid[0], mid[1]) as [number, number] }); }
    }
    out[key] = c;
    console.log(`${key}: ${c.ways.length} ways, ripple ${(Math.sqrt(c.ways.reduce((s, w) => s + w.ss, 0) / Math.max(1, c.ways.reduce((s, w) => s + w.n, 0))) * 1000).toFixed(1)} mm, spikes ${c.spikes}/${c.tris}`);
  }
  writeFileSync(flag('out') ?? 'artifacts/levels/ripple.json', JSON.stringify(out) + '\n');
}

main().catch(e => { console.error(e); process.exit(1); });
