// Ground v2 G2b on desktop Node: what a baked cell costs the ground worker, and what it draws, three ways.
//   today  buildCell(input)                                          (no ?groundV2)
//   g2a    source-traced buildCell(input), then applyGroundV2         (round 1/2's A/B: the full build plus the swap)
//   g2b    source-traced buildCell({ ...input, bakedSurface: keep }),  (the surface passes skipped except in the
//          then applyGroundV2 and, at LOD 0, the pose index           worker's own zone, groundV2Keep.ts, as groundWorker.ts)
// Per cell: input ms (shared), build ms, apply ms, pose ms, triangles and packed bytes sent, and the look parity of g2b
// against g2a: the triangles g2a draws that g2b does not (by layer, with their plan area), and the reverse. g2b skips
// only surface-owned passes, and g2a drops whatever of those the baked surface covers, so a g2a-only triangle is one the
// bake does not cover (a hole g2b would show). The baked files are read from the staging dir; the worker's code path
// (groundWorker.ts) is what this calls. `lost` splits g2a-only plan area into open water (cut by the water mask in
// the shader either way), raised (a fill over the baked ground by more than 0.6 m) and holes (dry, nothing drawn in g2b).
//   npx tsx scripts/own-ground/bench-ground-v2-g2b.ts [--dir=artifacts/ground-v2/staging] [--cells=a,b] [--lod=0|1] [--json=out.json]
import '../world/useBrowserMath.js';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { MeshoptDecoder } from 'meshoptimizer';
import { GroundStore, GAME_FRAME_SCALE, GAME_ORIGIN, waterTest } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell, type PackedMesh } from '../../src/canalRecall/ownGround/groundCell.ts';
import { applyGroundV2, readGroundV2 } from '../../src/canalRecall/ownGround/groundV2Loader.ts';
import { groundV2Keep, v2OwnZone } from '../../src/canalRecall/ownGround/groundV2Keep.ts';
import { floorCapsNear } from '../../src/canalRecall/ownGround/groundV2Caps.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';
import { FLAG_WORKER_SURFACE, decodeGrd2, frameOf } from '../../src/canalRecall/ownGround/groundV2Format.ts';
import { buildPoseIndex, poseHeight, poseIndexBytes } from '../../src/canalRecall/ownGround/groundV2Pose.ts';
import { setSourceTracing } from '../../src/canalRecall/ownGround/sourceTrace.ts';

const HELP = `npx tsx scripts/own-ground/bench-ground-v2-g2b.ts [--dir=artifacts/ground-v2/staging] [--cells=a,b] [--lod=0|1] [--json=out.json] [--g2c-zone]
Per baked cell: today / g2a / g2b worker build ms, apply and pose ms, triangles and bytes sent, g2b look parity against g2a.
--g2c-zone: G2c files take the G2c own zone (the runtime's \`?groundV2Zone=g2c\`), else the G2a zone (the default).`;
const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(HELP); process.exit(0); }
const opt = (n: string) => args.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const dir = opt('dir') ?? 'artifacts/ground-v2/staging', lod = (Number(opt('lod') ?? 0) === 1 ? 1 : 0) as 0 | 1;
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as { cells: Record<string, Record<string, unknown>> };
const keys = opt('cells')?.split(',') ?? Object.keys(index.cells).filter(k => index.cells[k][`lod${lod}`]).sort();

const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true, deterministic: true });
await store.init();
await MeshoptDecoder.ready;
const frame = frameOf(GAME_ORIGIN, GAME_FRAME_SCALE);

const sent = (c: BuiltCell) => { let t = 0, b = 0; for (const m of Object.values(c.layers) as PackedMesh[]) { if (!m) continue; t += m.indices.length / 3; b += m.positions.byteLength + m.normals.byteLength + (m.uvs?.byteLength ?? 0) + m.indices.byteLength + (m.colors?.byteLength ?? 0); } return { triangles: t, bytes: b }; };
/** The last triSet's triangle corners (x, y, z × 3) by key. */
const geom = new Map<string, number[]>();
/** Triangles keyed by their rounded (cm) vertices, per layer, with plan areas. */
const triSet = (c: BuiltCell) => {
  const out = new Map<string, number>();
  geom.clear();
  for (const [layer, m] of Object.entries(c.layers) as [string, PackedMesh][]) {
    if (!m) continue;
    const p = m.positions;
    for (let t = 0; t < m.indices.length; t += 3) {
      const v = [m.indices[t], m.indices[t + 1], m.indices[t + 2]].map(i => `${Math.round(p[3 * i] * 100)},${Math.round(p[3 * i + 1] * 100)},${Math.round(p[3 * i + 2] * 100)}`).sort();
      const a = m.indices[t] * 3, b = m.indices[t + 1] * 3, cc = m.indices[t + 2] * 3;
      const area = Math.abs((p[b] - p[a]) * (p[cc + 1] - p[a + 1]) - (p[cc] - p[a]) * (p[b + 1] - p[a + 1])) / 2;
      const k = `${layer}|${v.join('|')}`; out.set(k, (out.get(k) ?? 0) + area);
      geom.set(k, [p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[cc], p[cc + 1], p[cc + 2]]);
    }
  }
  return out;
};
const diff = (a: Map<string, number>, b: Map<string, number>) => {
  const by: Record<string, { n: number; m2: number }> = {};
  for (const [k, area] of a) if (!b.has(k)) { const l = k.slice(0, k.indexOf('|')); const e = (by[l] ??= { n: 0, m2: 0 }); e.n++; e.m2 += area; }
  for (const e of Object.values(by)) e.m2 = Math.round(e.m2 * 10) / 10;
  return by;
};

const rows: Record<string, unknown>[] = [];
for (const key of keys) {
  const bytes = new Uint8Array(gunzipSync(readFileSync(join(dir, `${key}.lod${lod}.bin.gz`))));
  const i0 = performance.now(); const input = await store.cellInput(key, lod, 'full'); const inputMs = performance.now() - i0;
  const t0 = performance.now(); const today = buildCell(input); const todayMs = performance.now() - t0;
  setSourceTracing(true);
  const a0 = performance.now(); const fullTraced = buildCell(input); const a1 = performance.now();
  const g2a = applyGroundV2(fullTraced, bytes, MeshoptDecoder, frame, store.cellRect(key)); const a2 = performance.now();
  const b0 = performance.now();
  const read = readGroundV2(bytes, MeshoptDecoder, frame, store.cellRect(key));
  const zone = 'decoded' in read ? v2OwnZone(input, floorCapsNear(CROSSINGS, input.project, input.surface.datumNAP, input.rect, 2), (read.decoded.header.flags & FLAG_WORKER_SURFACE) !== 0 && args.includes('--g2c-zone')) : null;
  const keep = zone && 'decoded' in read ? groundV2Keep(read.decoded, store.cellRect(key), zone) : null;
  const bz = performance.now();
  const skipTraced = buildCell({ ...input, bakedSurface: keep ? keep.keep : true }); const b1 = performance.now();
  const g2b = applyGroundV2(skipTraced, 'decoded' in read ? read.decoded : bytes, MeshoptDecoder, frame, store.cellRect(key), keep); const b2 = performance.now();
  setSourceTracing(false);
  const pose = lod === 0 && g2b.decoded ? buildPoseIndex(g2b.decoded) : null; const b3 = performance.now();
  if (!g2a.used || !g2b.used) { console.error(`${key}: refused (${g2a.reason ?? g2b.reason})`); continue; }
  const sb = triSet(g2b.cell), sa = triSet(g2a.cell);
  const onlyA = diff(sa, sb), onlyB = diff(sb, sa);
  // Where g2a draws a triangle g2b does not, sampled on a 0.5 m lattice inside the cell: open water (the land grid and
  // fills run into the water, where the shader's water mask cuts them; the bake stops at the water polygon), baked
  // surface below it by more than V2_REPLACE_DZ_M (a raised fill, g2b draws the baked ground there), or neither: dry
  // ground nothing draws in g2b (a hole).
  const rect = store.cellRect(key), dec = decodeGrd2(bytes, MeshoptDecoder), probe = buildPoseIndex(dec);
  const input2 = input as unknown as { waterAround: { polygons: never[] }[] }, wet = waterTest(input2.waterAround.flatMap(g => g.polygons), false);
  const lost = { wetM2: 0, raisedM2: 0, holeM2: 0, holeAt: [] as [number, number][], raisedAt: [] as [number, number, number][] };
  for (const [k] of sa) {
    if (sb.has(k)) continue;
    const g = geom.get(k)!, [ax, ay, az, bx, by, bz, cx, cy, cz] = g, d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (!d) continue;
    for (let x = Math.floor(Math.min(ax, bx, cx) * 2) / 2 + 0.25; x < Math.max(ax, bx, cx); x += 0.5) for (let y = Math.floor(Math.min(ay, by, cy) * 2) / 2 + 0.25; y < Math.max(ay, by, cy); y += 0.5) {
      const w1 = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / d, w2 = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / d, w3 = 1 - w1 - w2;
      if (w1 < 0 || w2 < 0 || w3 < 0 || !(x >= rect[0] && x < rect[2] && y >= rect[1] && y < rect[3])) continue;
      const h = poseHeight(probe, x, y), z = w1 * az + w2 * bz + w3 * cz;
      if (h === h) { if (z > h + 0.6) { lost.raisedM2 += 0.25; if (lost.raisedM2 % 200 === 0.25 && lost.raisedAt.length < 6) lost.raisedAt.push([+x.toFixed(1), +y.toFixed(1), +(z - h).toFixed(2)]); } } else if (wet(x, y)) lost.wetM2 += 0.25; else { lost.holeM2 += 0.25; if (lost.holeAt.length < 6) lost.holeAt.push([+x.toFixed(1), +y.toFixed(1)]); }
    }
  }
  const m2 = (d: Record<string, { m2: number }>) => Math.round(Object.values(d).reduce((s, e) => s + e.m2, 0) * 10) / 10;
  const row = { key, lod, inputMs: Math.round(inputMs), todayMs: Math.round(todayMs), g2aBuildMs: Math.round(a1 - a0), g2aApplyMs: Math.round(a2 - a1), g2bZoneMs: Math.round(bz - b0), g2bBuildMs: Math.round(b1 - bz), g2bApplyMs: Math.round(b2 - b1), poseMs: Math.round(b3 - b2),
    poseMB: pose ? +(poseIndexBytes(pose) / 1048576).toFixed(2) : null, today: sent(today), g2a: sent(g2a.cell), g2b: sent(g2b.cell),
    g2aDropped: g2a.dropped, g2bDropped: g2b.dropped, onlyG2aM2: m2(onlyA), onlyG2bM2: m2(onlyB), lost, onlyG2a: onlyA, onlyG2b: onlyB };
  rows.push(row);
  console.log(JSON.stringify(row));
}
const pct = (f: (r: any) => number, q: number) => { const a = rows.map(f).sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * q))]; };
const sum = (q: number) => ({ todayMs: pct(r => r.inputMs + r.todayMs, q), g2aMs: pct(r => r.inputMs + r.g2aBuildMs + r.g2aApplyMs, q), g2bMs: pct(r => r.inputMs + r.g2bZoneMs + r.g2bBuildMs + r.g2bApplyMs + r.poseMs, q), zoneMs: pct(r => r.g2bZoneMs, q),
  buildToday: pct(r => r.todayMs, q), buildG2b: pct(r => r.g2bBuildMs, q), todayMB: +(pct(r => r.today.bytes, q) / 1048576).toFixed(2), g2bMB: +(pct(r => r.g2b.bytes, q) / 1048576).toFixed(2), onlyG2aM2: pct(r => r.onlyG2aM2, q), holeM2: pct(r => r.lost.holeM2, q), raisedM2: pct(r => r.lost.raisedM2, q) });
const summary = { lod, cells: rows.length, p50: sum(0.5), p95: sum(0.95), max: sum(1) };
console.log(JSON.stringify(summary));
if (opt('json')) writeFileSync(opt('json')!, JSON.stringify({ summary, rows }, null, 1));
