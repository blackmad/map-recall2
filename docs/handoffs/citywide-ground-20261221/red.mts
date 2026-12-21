import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
const R = process.argv[2], LAT = +process.argv[3], LNG = +process.argv[4], HALF = +process.argv[5], OUT = process.argv[6], OPT = JSON.parse(process.argv[7] ?? '{}');
const { GroundStore, toLocal } = await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'));
const { buildCell, GROUND_LAYERS } = await import(join(R, 'src/canalRecall/ownGround/groundCell.ts'));
const { decodeRoadCell } = await import(join(R, 'src/canalRecall/ownGround/roadCells.ts'));
const ROOT = join(R, 'public/data/extracts/amsterdam');
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...OPT }); await store.init();
const [cx, cy] = toLocal(LNG, LAT), RES = 0.1, N = Math.round(2 * HALF / RES), x0 = cx - HALF, y0 = cy - HALF, key = store.cellAt(cx, cy);
const cell = buildCell(await store.cellInput(key, 0)); const L = GROUND_LAYERS as string[];
console.log('layers', L.filter(l => cell.layers[l]).join(' '));
const NOT = new Set(['deckBody', 'bollard', 'furniture', 'hedge', 'water', 'quay', 'track', 'tram']);
const top = new Uint8Array(N * N).fill(255), zt = new Float32Array(N * N).fill(-1e9);
for (const layer of L) { if (NOT.has(layer)) continue; const m = cell.layers[layer]; if (!m) continue; const li = L.indexOf(layer), p = m.positions, ix = m.indices;
  for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; const ax = (p[a] - x0) / RES, ay = (p[a + 1] - y0) / RES, bx = (p[b] - x0) / RES, by = (p[b + 1] - y0) / RES, qx = (p[c] - x0) / RES, qy = (p[c + 1] - y0) / RES;
    const mx0 = Math.max(0, Math.floor(Math.min(ax, bx, qx))), mx1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, qx))), my0 = Math.max(0, Math.floor(Math.min(ay, by, qy))), my1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, qy))); if (mx0 > mx1 || my0 > my1) continue; const det = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy); if (Math.abs(det) < 1e-9) continue;
    for (let j = my0; j <= my1; j++) for (let i = mx0; i <= mx1; i++) { const X = i + 0.5, Y = j + 0.5, u = ((by - qy) * (X - qx) + (qx - bx) * (Y - qy)) / det, v = ((qy - ay) * (X - qx) + (ax - qx) * (Y - qy)) / det; if (u < 0 || v < 0 || u + v > 1) continue; const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2], k = j * N + i; if (z > zt[k]) { zt[k] = z; top[k] = li; } } } }
const COL: Record<string, number[]> = { land: [150, 160, 120], asphalt: [75, 75, 78], klinker: [150, 120, 105], cycle: [215, 90, 80], paving: [215, 212, 205], kerb: [240, 240, 240], paint: [255, 255, 255], lawn: [120, 180, 85], square: [205, 200, 190], parking: [100, 100, 110] };
const img = Buffer.alloc(N * N * 3); const area: Record<string, number> = {};
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, o = ((N - 1 - j) * N + i) * 3, ln = top[k] === 255 ? 'none' : L[top[k]], c = COL[ln] ?? [120, 60, 160]; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; area[ln] = (area[ln] ?? 0) + RES * RES; }
// BGT outlines: cycle polygons black, islands/berm blue
const rc = await store.roadCell(key); const line = (a: number[], b: number[], c: number[]) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / RES * 1.5) + 1; for (let s = 0; s <= n; s++) { const X = a[0] + (b[0] - a[0]) * s / n, Y = a[1] + (b[1] - a[1]) * s / n, i = Math.floor((X - x0) / RES), j = Math.floor((Y - y0) / RES); if (i < 0 || j < 0 || i >= N || j >= N) continue; const o = ((N - 1 - j) * N + i) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; } };
const cnt: Record<string, number> = {};
for (const s of decodeRoadCell(rc).surfaces) { const c = s.c === 'cycle' || s.k === 'cycle' ? [0, 0, 0] : s.c === 'island' || s.c === 'berm' ? [0, 60, 255] : s.c === 'carriage' ? [255, 230, 0] : null; if (!c) continue; for (const r of s.rings) for (let i = 0; i < r.length; i++) line(r[i], r[(i + 1) % r.length], c); if (s.rings[0].some((p: number[]) => Math.abs(p[0] - cx) < HALF && Math.abs(p[1] - cy) < HALF)) cnt[`${s.c}/${s.k}`] = (cnt[`${s.c}/${s.k}`] ?? 0) + 1; }
writeFileSync(OUT + '.ppm', Buffer.concat([Buffer.from(`P6 ${N} ${N} 255\n`), img])); console.log(key, JSON.stringify(cnt), JSON.stringify(Object.fromEntries(Object.entries(area).map(([k, v]) => [k, Math.round(v)]))));
