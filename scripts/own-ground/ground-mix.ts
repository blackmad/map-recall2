// Grey/green mixing and angular open ground (lane ground-tonight-20261218, T1 and T2), measured on cells built as the worker
// builds them. Per cell, on a 0.5 m raster of every surface layer's height:
//   mix     a green or land surface and a paved one drawn within MIX_M of each other in height at the same point (they can
//           interleave); `visible`: of it, where the lower of the two is the paving (green drawn over paving)
//   over    a green or land surface standing above the topmost paved one, any height to OVER_MAX_M
//   poke    a lower-ranked green or land surface (groundAudit.ts SURFACE_RANK) above the highest-ranked surface there, paved
//           or green (pitches, turf and clay, are left out: they lie on the parks by design): the bare land (beige) through a lawn reads as grey/green mixing too
// and on the visible green and land triangles (the topmost surface at their centroid, no deck within DECK_M):
//   angle   the angle between neighbouring triangles' planes, weighted by a third of both areas (the histogram's shares)
//   shade   the same angle between the triangles' drawn (vertex) normals at their shared edge: what the light shows
//
//   node --import tsx scripts/own-ground/ground-mix.ts --opts '{"levels":true}' --out on.json [--cells=-4_-1,0_-2]
//   node --import tsx scripts/own-ground/ground-mix.ts --compare off.json on.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { SURFACE_RANK } from '../../src/canalRecall/ownGround/groundAudit.ts';
import { buildCell, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';

const ROOT = 'public/data/extracts/amsterdam';
const args = process.argv.slice(2);
const flag = (k: string): string | undefined => { const a = args.find(x => x.startsWith(`--${k}=`)); if (a) return a.slice(k.length + 3); const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

/** David's reports (feedback ids) and the angular-terrain classes measured round them: `[id, lng, lat]`. */
export const MIX_SPOTS: readonly [string, number, number][] = [
  ['ab50459f', 4.8476, 52.36128], ['a5806a8e', 4.84224, 52.3586], ['9b6ab131', 4.87925, 52.3586], ['a631e11d', 4.8666, 52.36731],
  ['53b04137', 4.89628, 52.36622], ['ceee65cd', 4.889, 52.3827], ['0949a52a', 4.92402, 52.37531],
];
const GREEN: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['land', 'park', 'wood', 'lawn', 'bed', 'shrub', 'bark', 'garden', 'bare'] as GroundLayer[]);
const PAVED: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'square', 'parking', 'parkGravel', 'parkPath', 'gravel'] as GroundLayer[]);
const DECK: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['deckTop', 'deckBody', 'ballast', 'track'] as GroundLayer[]);
const RES = 0.5, MIX_M = 0.05, OVER_MAX_M = 1, SPOT_M = 60, BINS = [1, 2, 4, 6, 8, 10, 15, 20, 30, 45, 90];

export interface Row { mix: number; visible: number; over: number; poke: number; depth: number[]; tiles: Record<string, number>; pairs: Record<string, number>; green: number; angle: number[]; shade: number[]; byLayer: Record<string, [number, number]> }
const DEPTHS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.3, 1];
export const empty = (): Row => ({ mix: 0, visible: 0, over: 0, poke: 0, depth: DEPTHS.map(() => 0), tiles: {}, pairs: {}, green: 0, angle: BINS.map(() => 0), shade: BINS.map(() => 0), byLayer: {} });
const bin = (deg: number) => { const i = BINS.findIndex(b => deg <= b); return i < 0 ? BINS.length - 1 : i; };

export function measure(cell: BuiltCell, rows: (x: number, y: number) => Row[]): void {
  const [x0, y0, x1, y1] = cell.rect, n = Math.round((x1 - x0) / RES), h = Math.round((y1 - y0) / RES);
  const top = new Map<GroundLayer, Float32Array>();
  const each = (layer: GroundLayer, f: (i: number, a: number, b: number, c: number) => void) => { const m = cell.layers[layer]; if (m) for (let i = 0; i < m.indices.length; i += 3) f(i, m.indices[i] * 3, m.indices[i + 1] * 3, m.indices[i + 2] * 3); };
  for (const layer of Object.keys(cell.layers) as GroundLayer[]) {
    if (!GREEN.has(layer) && !PAVED.has(layer) && !DECK.has(layer)) continue;
    const buf = new Float32Array(n * h).fill(NaN), p = cell.layers[layer]!.positions;
    each(layer, (_, a, b, c) => {
      const ax = p[a], ay = p[a + 1], bx = p[b], by = p[b + 1], cx = p[c], cy = p[c + 1], det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-9) return;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / RES - 0.5)), i1 = Math.min(n - 1, Math.floor((Math.max(ax, bx, cx) - x0) / RES - 0.5));
      const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / RES - 0.5)), j1 = Math.min(h - 1, Math.floor((Math.max(ay, by, cy) - y0) / RES - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * RES, y = y0 + (j + 0.5) * RES, u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2], k = j * n + i;
        if (!(buf[k] >= z)) buf[k] = z;
      }
    });
    top.set(layer, buf);
  }
  const green = [...top].filter(([l]) => GREEN.has(l)), paved = [...top].filter(([l]) => PAVED.has(l)), deck = [...top].filter(([l]) => DECK.has(l)), m2 = RES * RES;
  const surf = new Float32Array(n * h).fill(NaN), by = new Int16Array(n * h).fill(-1), all = [...top];
  for (let k = 0; k < n * h; k++) {
    all.forEach(([, b], li) => { if (b[k] === b[k] && !(surf[k] >= b[k])) { surf[k] = b[k]; by[k] = li; } });
    if (by[k] >= 0 && GREEN.has(all[by[k]][0])) {
      const r0 = SURFACE_RANK[all[by[k]][0]] ?? 0; let best = r0, bl = '', bz = 0;
      for (const [l, b] of all) { const r = SURFACE_RANK[l] ?? 0; if (b[k] === b[k] && r > best && surf[k] - b[k] <= OVER_MAX_M && !DECK.has(l)) { best = r; bl = l; bz = b[k]; } }
      if (bl) { const d = surf[k] - bz, di = DEPTHS.findIndex(v => d <= v), x = x0 + ((k % n) + 0.5) * RES, y = y0 + (Math.floor(k / n) + 0.5) * RES, key = `${all[by[k]][0]}>${bl}`, tile = `${Math.floor(x / 20) * 20 + 10},${Math.floor(y / 20) * 20 + 10}`; for (const r of rows(x, y)) { r.poke += m2; r.depth[di < 0 ? DEPTHS.length - 1 : di] += m2; r.pairs[key] = (r.pairs[key] ?? 0) + m2; r.tiles[tile] = (r.tiles[tile] ?? 0) + m2; } }
    }
    let g = -Infinity, p = -Infinity;
    for (const [, b] of green) if (b[k] > g) g = b[k];
    for (const [, b] of paved) if (b[k] > p) p = b[k];
    if (g === -Infinity || p === -Infinity) continue;
    const mix = Math.abs(g - p) <= MIX_M, over = g > p && g - p <= OVER_MAX_M;
    if (!mix && !over) continue;
    const x = x0 + ((k % n) + 0.5) * RES, y = y0 + (Math.floor(k / n) + 0.5) * RES;
    for (const r of rows(x, y)) { if (mix) { r.mix += m2; if (over) r.visible += m2; } if (over) r.over += m2; }
  }
  // Visible green and land triangles and their neighbours across welded edges (over the layers).
  interface T { n: [number, number, number]; s: [number, number, number][]; a: number; l: string }
  const edges = new Map<string, { t: T; s: [number, number, number] }[]>(), key = (x: number, y: number) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const mids = new Map<string, [number, number]>();
  for (const [layer] of green) {
    const m = cell.layers[layer]!, p = m.positions, nr = m.normals, li = all.findIndex(q => q[0] === layer);
    each(layer, (_, a, b, c) => {
      const cx = (p[a] + p[b] + p[c]) / 3, cy = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, i = Math.floor((cx - x0) / RES), j = Math.floor((cy - y0) / RES);
      if (i < 0 || j < 0 || i >= n || j >= h || by[j * n + i] !== li || deck.some(([, d]) => d[j * n + i] === d[j * n + i])) return;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz), area = Math.abs(nz) / 2;
      if (!(l > 0) || area < 0.01) return;
      const t: T = { n: [nx / l, ny / l, nz / l], s: [], a: area, l: layer };
      for (const r of rows(cx, cy)) r.green += area;
      for (const [q, w] of [[a, b], [b, c], [c, a]] as const) {
        const k1 = key(p[q], p[q + 1]), k2 = key(p[w], p[w + 1]), k = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
        const s: [number, number, number] = [nr[q] + nr[w], nr[q + 1] + nr[w + 1], nr[q + 2] + nr[w + 2]], sl = Math.hypot(...s) || 1;
        const e = { t, s: [s[0] / sl, s[1] / sl, s[2] / sl] as [number, number, number] };
        const list = edges.get(k); if (list) list.push(e); else { edges.set(k, [e]); mids.set(k, [(p[q] + p[w]) / 2, (p[q + 1] + p[w + 1]) / 2]); }
      }
    });
  }
  const deg = (a: readonly number[], b: readonly number[]) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI;
  for (const [k, list] of edges) {
    if (list.length !== 2) continue;
    const [p, q] = list, w = (p.t.a + q.t.a) / 3, a = deg(p.t.n, q.t.n), s = deg(p.s, q.s), [x, y] = mids.get(k)!;
    for (const r of rows(x, y)) { r.angle[bin(a)] += w; r.shade[bin(s)] += w; const b = (r.byLayer[p.t.l] ??= [0, 0]); b[0] += w; if (a > 6) b[1] += w; }
  }
}

export const share = (h: number[], over: number) => { const t = h.reduce((a, b) => a + b, 0) || 1; return 100 * h.reduce((a, v, i) => a + ((i ? BINS[i - 1] : 0) >= over ? v : 0), 0) / t; };
const line = (r: Row) => `poke ${r.poke.toFixed(0)} m2 (by depth to ${DEPTHS.map(d => d * 100).join('/')} cm: ${r.depth.map(v => v.toFixed(0)).join('/')}); mix ${r.mix.toFixed(0)} m2 (green over paving ${r.visible.toFixed(0)}), green standing over paving ${r.over.toFixed(0)} m2; green ${(r.green / 1e4).toFixed(1)} ha, angle > 4/6/10/20 deg ${[4, 6, 10, 20].map(d => share(r.angle, d).toFixed(1)).join('/')} %, shade ${[4, 6, 10, 20].map(d => share(r.shade, d).toFixed(1)).join('/')} %`;

async function main(): Promise<void> {
  if (args[0] === '--compare') { const [a, b] = args.slice(1, 3).map(f => JSON.parse(readFileSync(f, 'utf8')) as Record<string, Row>); for (const k of Object.keys(b)) console.log(`${k}\n  ${line(a[k])}\n  ${line(b[k])}`); return; }
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...JSON.parse(flag('opts') ?? '{}') });
  await store.init();
  const spots = MIX_SPOTS.map(([id, lng, lat]) => ({ id, p: toLocal(lng, lat) }));
  const cells = flag('cells')?.split(',') ?? [...new Set(spots.flatMap(s => [store.cellAt(s.p[0], s.p[1]), ...[[70, 0], [-70, 0], [0, 70], [0, -70]].map(d => store.cellAt(s.p[0] + d[0], s.p[1] + d[1]))]))];
  const out: Record<string, Row> = { total: empty() };
  for (const key of cells) {
    const row = (out[key] = empty());
    measure(buildCell(await store.cellInput(key, 0)), (x, y) => { const r = [out.total, row]; for (const s of spots) if (Math.hypot(x - s.p[0], y - s.p[1]) <= SPOT_M) r.push(out[s.id] ??= empty()); return r; });
  }
  const f = flag('out') ?? 'artifacts/ground-mix/mix.json'; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(out) + '\n');
  for (const [k, r] of Object.entries(out)) console.log(`${k}: ${line(r)}`);
  const t = out.total; console.log('pairs', Object.entries(t.pairs).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '));
  console.log('angle bins', BINS.join(' '), '|', t.angle.map(v => v.toFixed(0)).join(' '), '| shade', t.shade.map(v => v.toFixed(0)).join(' '));
  console.log('layers (area, share > 6 deg)', Object.entries(t.byLayer).map(([k, v]) => `${k} ${v[0].toFixed(0)} ${(100 * v[1] / (v[0] || 1)).toFixed(0)}%`).join(', '));
  console.log('worst 20 m tiles', Object.entries(t.tiles).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => { const [x, y] = k.split(',').map(Number), p = fromLocal(x, y); return `${p[1].toFixed(5)},${p[0].toFixed(5)} ${v.toFixed(0)}`; }).join(' | '));
}
if (process.argv[1]?.endsWith('/ground-mix.ts')) main().catch(e => { console.error(e); process.exit(1); });
